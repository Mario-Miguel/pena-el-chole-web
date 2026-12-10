ALTER TABLE user_account ADD COLUMN google_sub TEXT;
ALTER TABLE user_account ADD UNIQUE(google_sub);
ALTER TABLE user_account ADD COLUMN google_email TEXT;
ALTER TABLE user_account ALTER COLUMN password_hash DROP NOT NULL;

CREATE TABLE google_auth_application(
    id VARCHAR(36) PRIMARY KEY,
    member_id VARCHAR(36) NOT NULL REFERENCES member(id),
    member_name TEXT NOT NULL,
    email TEXT NOT NULL,
    google_sub TEXT NOT NULL,
    google_name TEXT,
    state TEXT NOT NULL,
    created_date TIMESTAMPTZ NOT NULL,
    updated_date TIMESTAMPTZ NOT NULL,
    created_by_id VARCHAR(36),
    UNIQUE(google_sub)
);