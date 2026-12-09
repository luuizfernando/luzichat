-- Usuários autorizados a usar o Luzichat.
-- Os e-mails NÃO são inseridos aqui: a migration Java repetível AuthorizedUsersMigration
-- lê a lista da variável de ambiente LUZICHAT_AUTHORIZED_EMAILS.
CREATE TABLE authorized_user (
    id                            BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    email                         VARCHAR(254) NOT NULL,
    display_name                  VARCHAR(100) NOT NULL,
    handle                        VARCHAR(64)  NOT NULL,
    password_hash                 VARCHAR(255),
    temporary_password_hash       VARCHAR(255),
    temporary_password_created_at TIMESTAMPTZ,
    email_confirmed               BOOLEAN      NOT NULL DEFAULT FALSE,
    active                        BOOLEAN      NOT NULL DEFAULT TRUE,
    failed_login_attempts         INT          NOT NULL DEFAULT 0,
    locked_until                  TIMESTAMPTZ,
    created_at                    TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at                    TIMESTAMPTZ  NOT NULL DEFAULT now(),
    CONSTRAINT authorized_user_email_uk UNIQUE (email),
    CONSTRAINT authorized_user_handle_uk UNIQUE (handle),
    CONSTRAINT authorized_user_email_normalized_ck CHECK (email = lower(trim(email))),
    CONSTRAINT authorized_user_temporary_password_ck
        CHECK ((temporary_password_hash IS NULL) = (temporary_password_created_at IS NULL))
);
