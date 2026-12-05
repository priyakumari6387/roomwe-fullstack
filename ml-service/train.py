import os
import joblib
import pandas as pd
import numpy as np

from sklearn.ensemble import RandomForestRegressor
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.model_selection import train_test_split
from sklearn.metrics import mean_absolute_error, r2_score

os.makedirs("models", exist_ok=True)


FEATURES = [
    "roomType_match",
    "sleep_match",
    "food_match",
    "location_match",
    "budget_overlap",
    "lifestyle_match",
    "cleanliness_match",
    "interests_overlap",
    "goals_match",
    "floor_match",
]


def generate_synthetic_data(num_samples=10000):
    np.random.seed(42)

    data = {
        "roomType_match": np.random.choice(
            [0, 1], num_samples, p=[0.2, 0.8]
        ),

        "sleep_match": np.random.choice(
            [0, 0.5, 1], num_samples, p=[0.3, 0.2, 0.5]
        ),

        "food_match": np.random.choice(
            [0, 0.5, 1], num_samples, p=[0.3, 0.2, 0.5]
        ),

        "location_match": np.random.choice(
            [0, 0.4, 0.6, 1], num_samples
        ),

        "budget_overlap": np.random.choice(
            [0, 1], num_samples, p=[0.1, 0.9]
        ),

        "lifestyle_match": np.random.choice(
            [0, 0.5, 1], num_samples
        ),

        "cleanliness_match": np.random.choice(
            [0, 0.5, 1], num_samples
        ),

        "interests_overlap": np.random.choice(
            [0, 1], num_samples
        ),

        "goals_match": np.random.choice(
            [0, 0.6, 1], num_samples
        ),

        "floor_match": np.random.choice(
            [0, 0.5, 1], num_samples
        ),
    }

    df = pd.DataFrame(data)

    # Same weights as RoomWe rule-based matching engine
    rule_score = (
        df["roomType_match"] * 20
        + df["sleep_match"] * 15
        + df["food_match"] * 10
        + df["location_match"] * 10
        + df["budget_overlap"] * 10
        + df["lifestyle_match"] * 10
        + df["cleanliness_match"] * 10
        + df["interests_overlap"] * 5
        + df["goals_match"] * 5
        + df["floor_match"] * 5
    )

    # Small noise to make the model learn a little generalization
    noise = np.random.normal(0, 2.0, num_samples)

    df["compatibility_score"] = np.clip(
        rule_score + noise,
        0,
        100
    )

    return df


if __name__ == "__main__":

    print("Generating synthetic training data...")

    df = generate_synthetic_data()

    X = df[FEATURES]
    y = df["compatibility_score"]

    X_train, X_test, y_train, y_test = train_test_split(
        X,
        y,
        test_size=0.2,
        random_state=42
    )

    print("Training Random Forest Regression Model...")

    pipeline = Pipeline([
        ("scaler", StandardScaler()),
        (
            "regressor",
            RandomForestRegressor(
                n_estimators=200,
                max_depth=12,
                random_state=42,
                n_jobs=-1
            )
        )
    ])

    pipeline.fit(X_train, y_train)

    predictions = pipeline.predict(X_test)

    mae = mean_absolute_error(y_test, predictions)
    r2 = r2_score(y_test, predictions)

    print(f"Mean Absolute Error: {mae:.2f}")
    print(f"R2 Score: {r2:.4f}")

    model_path = "models/roommate_matcher_v1.pkl"

    joblib.dump(pipeline, model_path)

    print(f"Model saved to {model_path}")
