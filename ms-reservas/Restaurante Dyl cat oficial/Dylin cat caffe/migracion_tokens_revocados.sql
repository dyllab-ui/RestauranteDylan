CREATE TABLE IF NOT EXISTS ms_auth.tokens_revocados (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    token_hash CHAR(64) NOT NULL UNIQUE,
    expira_en DATETIME NOT NULL,
    created_at TIMESTAMP NULL DEFAULT NULL,
    INDEX idx_tokens_revocados_expira (expira_en)
);

CREATE TABLE IF NOT EXISTS ms_reservas.tokens_revocados (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    token_hash CHAR(64) NOT NULL UNIQUE,
    expira_en DATETIME NOT NULL,
    created_at TIMESTAMP NULL DEFAULT NULL,
    INDEX idx_tokens_revocados_expira (expira_en)
);

CREATE TABLE IF NOT EXISTS ms_productos.tokens_revocados (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    token_hash CHAR(64) NOT NULL UNIQUE,
    expira_en DATETIME NOT NULL,
    created_at TIMESTAMP NULL DEFAULT NULL,
    INDEX idx_tokens_revocados_expira (expira_en)
);

CREATE TABLE IF NOT EXISTS ms_pedidos.tokens_revocados (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    token_hash CHAR(64) NOT NULL UNIQUE,
    expira_en DATETIME NOT NULL,
    created_at TIMESTAMP NULL DEFAULT NULL,
    INDEX idx_tokens_revocados_expira (expira_en)
);
