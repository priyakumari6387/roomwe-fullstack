import React from 'react';

/**
 * SkeletonLoader components for RoomWe.
 * All use the `.skeleton` utility from index.css (shimmer animation).
 *
 * Exports:
 *  - RoommateCardSkeleton   — placeholder for a roommate browse card
 *  - HostelCardSkeleton     — placeholder for a hostel listing card
 *  - NotificationSkeleton   — placeholder for a notification list row
 *  - DashboardStatSkeleton  — placeholder for a dashboard stat block
 */

/* ─── Shared helper ────────────────────────────────────────────────────────── */
const Sk = ({ className = '' }) => (
  <div className={`skeleton ${className}`} aria-hidden="true" />
);

/* ─── Roommate Card Skeleton ─────────────────────────────────────────────── */
export const RoommateCardSkeleton = () => (
  <div className="bg-white rounded-2xl shadow-card p-4 flex flex-col gap-3 animate-fade-in">
    {/* Avatar + name block */}
    <div className="flex items-center gap-3">
      <Sk className="w-12 h-12 rounded-full" />
      <div className="flex-1 space-y-2">
        <Sk className="h-4 w-32 rounded" />
        <Sk className="h-3 w-24 rounded" />
      </div>
      {/* Compat badge */}
      <Sk className="w-12 h-6 rounded-full" />
    </div>

    {/* Bio lines */}
    <div className="space-y-2">
      <Sk className="h-3 w-full rounded" />
      <Sk className="h-3 w-4/5 rounded" />
    </div>

    {/* Tags */}
    <div className="flex gap-2">
      <Sk className="h-5 w-16 rounded-full" />
      <Sk className="h-5 w-20 rounded-full" />
      <Sk className="h-5 w-14 rounded-full" />
    </div>

    {/* Budget + location */}
    <div className="flex justify-between items-center pt-1">
      <Sk className="h-4 w-28 rounded" />
      <Sk className="h-4 w-20 rounded" />
    </div>

    {/* Action buttons */}
    <div className="flex gap-2 pt-1">
      <Sk className="h-9 flex-1 rounded-xl" />
      <Sk className="h-9 flex-1 rounded-xl" />
    </div>
  </div>
);

/* ─── Hostel Card Skeleton ───────────────────────────────────────────────── */
export const HostelCardSkeleton = () => (
  <div className="bg-white rounded-2xl shadow-card overflow-hidden animate-fade-in">
    {/* Hero image */}
    <Sk className="w-full h-44 rounded-none" />

    <div className="p-4 space-y-3">
      {/* Name + rating */}
      <div className="flex justify-between items-start">
        <Sk className="h-4 w-40 rounded" />
        <Sk className="h-4 w-14 rounded" />
      </div>

      {/* Location */}
      <Sk className="h-3 w-32 rounded" />

      {/* Amenity chips */}
      <div className="flex gap-2 flex-wrap">
        <Sk className="h-5 w-12 rounded-full" />
        <Sk className="h-5 w-16 rounded-full" />
        <Sk className="h-5 w-10 rounded-full" />
        <Sk className="h-5 w-14 rounded-full" />
      </div>

      {/* Price + CTA */}
      <div className="flex justify-between items-center pt-1">
        <Sk className="h-5 w-24 rounded" />
        <Sk className="h-9 w-28 rounded-xl" />
      </div>
    </div>
  </div>
);

/* ─── Notification Row Skeleton ──────────────────────────────────────────── */
export const NotificationSkeleton = () => (
  <div className="flex items-start gap-3 p-4 animate-fade-in">
    {/* Avatar */}
    <Sk className="w-10 h-10 rounded-full shrink-0" />

    {/* Text content */}
    <div className="flex-1 space-y-2">
      <Sk className="h-3 w-3/4 rounded" />
      <Sk className="h-3 w-1/2 rounded" />
    </div>

    {/* Timestamp + dot */}
    <div className="flex flex-col items-end gap-2 shrink-0">
      <Sk className="h-3 w-12 rounded" />
      <Sk className="w-2 h-2 rounded-full" />
    </div>
  </div>
);

/* ─── Dashboard Stat Block Skeleton ──────────────────────────────────────── */
export const DashboardStatSkeleton = () => (
  <div className="bg-white rounded-2xl shadow-card p-4 flex items-center gap-4 animate-fade-in">
    {/* Icon circle */}
    <Sk className="w-11 h-11 rounded-xl shrink-0" />

    {/* Label + value */}
    <div className="space-y-2 flex-1">
      <Sk className="h-3 w-20 rounded" />
      <Sk className="h-5 w-12 rounded" />
    </div>
  </div>
);

/* ─── Default export (named exports are preferred) ───────────────────────── */
export default {
  RoommateCardSkeleton,
  HostelCardSkeleton,
  NotificationSkeleton,
  DashboardStatSkeleton,
};
