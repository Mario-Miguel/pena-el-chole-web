-- Enlaces de la página Enlaces, agrupados por "folder" (texto libre).
CREATE TABLE useful_link(
    id VARCHAR(36) PRIMARY KEY,
    title TEXT NOT NULL,
    url TEXT NOT NULL,
    description TEXT,
    folder TEXT,
    icon TEXT,
    created_date TIMESTAMPTZ NOT NULL,
    updated_date TIMESTAMPTZ NOT NULL,
    created_by_id VARCHAR(36)
);
