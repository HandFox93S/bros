-- BROS v1.1 Migration: Bro Types (Persona vs Azienda), ID Card KYC Verification, Account Moderation

ALTER TABLE users ADD COLUMN bro_type TEXT NOT NULL DEFAULT 'persona';
ALTER TABLE users ADD COLUMN company_name TEXT NOT NULL DEFAULT '';
ALTER TABLE users ADD COLUMN vat_number TEXT NOT NULL DEFAULT '';
ALTER TABLE users ADD COLUMN verification_status TEXT NOT NULL DEFAULT 'none';
ALTER TABLE users ADD COLUMN verification_note TEXT NOT NULL DEFAULT '';
ALTER TABLE users ADD COLUMN id_document_front TEXT NOT NULL DEFAULT '';
ALTER TABLE users ADD COLUMN id_document_back TEXT NOT NULL DEFAULT '';
ALTER TABLE users ADD COLUMN account_status TEXT NOT NULL DEFAULT 'active';

CREATE INDEX IF NOT EXISTS idx_users_role_verif ON users(role, verification_status);

-- Classify existing Siracusa Bros into Persona vs Azienda and mark them approved
UPDATE users
SET bro_type = 'persona', verification_status = 'approved', verified = 1
WHERE id IN ('usr-luca-bro', 'usr-matteo-bro');

UPDATE users
SET bro_type = 'azienda',
    company_name = 'Ortigia Clean S.r.l.s.',
    vat_number = 'IT02145890891',
    fiscal_type = 'piva',
    verification_status = 'approved',
    verified = 1
WHERE id = 'usr-elena-bro';

UPDATE users
SET bro_type = 'azienda',
    company_name = 'Verde & Impianti Siracusa',
    vat_number = 'IT01984320894',
    fiscal_type = 'piva',
    verification_status = 'approved',
    verified = 1
WHERE id = 'usr-salvo-bro';
