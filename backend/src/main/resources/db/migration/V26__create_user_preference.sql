CREATE TABLE user_preference(
    member_id VARCHAR(36) PRIMARY KEY REFERENCES member(id),
    data JSONB NOT NULL,
    created_date TIMESTAMPTZ NOT NULL,
    updated_date TIMESTAMPTZ NOT NULL
);

ALTER TABLE user_preference
      ADD CONSTRAINT user_preference_data_size CHECK (octet_length(data::text) <= 65536);