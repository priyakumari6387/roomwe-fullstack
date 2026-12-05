const { createServer } = require('http');
const { Server } = require('socket.io');
const ioc = require('socket.io-client');
const app = require('../src/server');
const prisma = require('../src/utils/prismaClient');
const { generateToken } = require('../src/config/jwtConfig');
const bcrypt = require('bcrypt');
const { initSocket } = require('../src/socket/socketServer');

describe('Socket.IO Chat', () => {
  let io, serverSocket, clientSocketA, clientSocketB, clientSocketC;
  let studentA_token, studentA_id;
  let studentB_token, studentB_id;
  let studentC_token, studentC_id;
  let conversationId;
  let httpServer;
  let port;

  beforeAll((done) => {
    httpServer = createServer(app);
    io = initSocket(httpServer);
    
    httpServer.listen(() => {
      port = httpServer.address().port;
      
      prisma.notification.deleteMany({}).then(() => 
      prisma.message.deleteMany({})).then(() => 
      prisma.conversation.deleteMany({})).then(() => 
      prisma.matchRequest.deleteMany({})).then(() => 
      prisma.match.deleteMany({})).then(() => 
      prisma.studentProfile.deleteMany({})).then(() => 
      prisma.user.deleteMany({})).then(async () => {
        const salt = await bcrypt.genSalt(10);
        const password = await bcrypt.hash('password', salt);

        const createStudent = async (email, name) => {
          const user = await prisma.user.create({ data: { email, password, role: 'STUDENT' } });
          await prisma.studentProfile.create({ data: { userId: user.id, name } });
          return { id: user.id, token: generateToken(user.id) };
        };

        const sA = await createStudent('sa_socket@match.com', 'SA');
        studentA_id = sA.id;
        studentA_token = sA.token;

        const sB = await createStudent('sb_socket@match.com', 'SB');
        studentB_id = sB.id;
        studentB_token = sB.token;

        const sC = await createStudent('sc_socket@match.com', 'SC');
        studentC_id = sC.id;
        studentC_token = sC.token;

        const match = await prisma.match.create({
          data: {
            user1Id: studentA_id,
            user2Id: studentB_id,
            score: 90,
            status: 'ACTIVE'
          }
        });
        
        const conv = await prisma.conversation.create({
          data: { matchId: match.id }
        });
        conversationId = conv.id;
        
        done();
      });
    });
  });

  afterAll((done) => {
    io.close();
    if (clientSocketA) clientSocketA.disconnect();
    if (clientSocketB) clientSocketB.disconnect();
    if (clientSocketC) clientSocketC.disconnect();
    httpServer.close(async () => {
      await prisma.notification.deleteMany({});
      await prisma.message.deleteMany({});
      await prisma.conversation.deleteMany({});
      await prisma.matchRequest.deleteMany({});
      await prisma.match.deleteMany({});
      await prisma.studentProfile.deleteMany({});
      await prisma.user.deleteMany({ where: { role: 'STUDENT' } });
      await prisma.$disconnect();
      done();
    });
  });

  it('should reject socket connection without token', (done) => {
    const socket = ioc(`http://localhost:${port}`);
    socket.on('connect_error', (err) => {
      expect(err.message).toMatch(/token missing/i);
      socket.disconnect();
      done();
    });
  });

  it('should reject socket connection with invalid token', (done) => {
    const socket = ioc(`http://localhost:${port}`, {
      auth: { token: 'invalid_token' }
    });
    socket.on('connect_error', (err) => {
      expect(err.message).toMatch(/invalid token/i);
      socket.disconnect();
      done();
    });
  });

  it('should accept valid socket connection', (done) => {
    clientSocketA = ioc(`http://localhost:${port}`, {
      auth: { token: studentA_token }
    });
    clientSocketA.on('connect', () => {
      expect(clientSocketA.connected).toBe(true);
      done();
    });
  });

  it('unauthorized user cannot join conversation room', (done) => {
    clientSocketC = ioc(`http://localhost:${port}`, {
      auth: { token: studentC_token }
    });
    
    clientSocketC.on('connect', () => {
      clientSocketC.emit('join_conversation', { conversationId }, (res) => {
        expect(res.success).toBe(false);
        expect(res.message).toContain('Not authorized');
        done();
      });
    });
  });

  it('authorized user can join conversation room', (done) => {
    clientSocketA.emit('join_conversation', { conversationId }, (res) => {
      expect(res.success).toBe(true);
      done();
    });
  });

  it('should send and receive a message correctly', (done) => {
    // Setup B to receive the message
    clientSocketB = ioc(`http://localhost:${port}`, {
      auth: { token: studentB_token }
    });

    clientSocketB.on('connect', () => {
      clientSocketB.emit('join_conversation', { conversationId }, (joinRes) => {
        expect(joinRes.success).toBe(true);
        
        // Listen for new message on B
        clientSocketB.once('new_message', (msg) => {
          expect(msg.content).toBe('Hi Student B');
          expect(msg.senderId).toBe(studentA_id);
          done();
        });

        // A sends message
        clientSocketA.emit('send_message', { conversationId, content: 'Hi Student B' }, (res) => {
          expect(res.success).toBe(true);
          expect(res.data.content).toBe('Hi Student B');
        });
      });
    });
  });
  
  it('unauthorized user does not receive messages', (done) => {
    // C is connected but shouldn't get the message
    let cReceived = false;
    clientSocketC.on('new_message', () => { cReceived = true; });

    clientSocketB.emit('send_message', { conversationId, content: 'Hi Student A' }, (res) => {
      expect(res.success).toBe(true);
      
      setTimeout(() => {
        expect(cReceived).toBe(false);
        done();
      }, 500); // wait 500ms to ensure C didn't get it
    });
  });

  it('can mark message as read via socket', (done) => {
    // A sends message
    clientSocketA.emit('send_message', { conversationId, content: 'Read me' }, (res) => {
      expect(res.success).toBe(true);
      const msgId = res.data.id;
      
      // B marks it read
      clientSocketB.emit('message_read', { messageId: msgId }, (readRes) => {
        expect(readRes.success).toBe(true);
        expect(readRes.data.isRead).toBe(true);
        done();
      });
    });
  });
});
