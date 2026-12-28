CREATE TABLE leads (
 id TEXT PRIMARY KEY NOT NULL,
 name TEXT NOT NULL, organizationKey TEXT NOT NULL,
 contact TEXT NOT NULL, phone TEXT NOT NULL, email TEXT NOT NULL,
 size TEXT NOT NULL, description TEXT NOT NULL, source TEXT NOT NULL,
 referrer TEXT NOT NULL, utmSource TEXT NOT NULL, utmMedium TEXT NOT NULL, utmCampaign TEXT NOT NULL,
 privacyVersion TEXT, consentedAt INTEGER,
 status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','following','trial','converted','closed')),
 owner TEXT NOT NULL DEFAULT '', closeReason TEXT NOT NULL DEFAULT '',
 orgId INTEGER UNIQUE, orgCode TEXT NOT NULL DEFAULT '',
 start TEXT NOT NULL DEFAULT '', end TEXT NOT NULL DEFAULT '', convertedAt INTEGER,
 lastFollowedAt INTEGER, nextFollow TEXT NOT NULL DEFAULT '',
 submissionCount INTEGER NOT NULL DEFAULT 0, lastSubmittedAt INTEGER NOT NULL,
 version INTEGER NOT NULL DEFAULT 0, createdAt INTEGER NOT NULL, updatedAt INTEGER NOT NULL
);
CREATE UNIQUE INDEX active_customer ON leads(organizationKey,email) WHERE status <> 'closed';
CREATE INDEX by_phone ON leads(phone);
CREATE INDEX by_email ON leads(email);
CREATE INDEX by_org ON leads(organizationKey);
CREATE INDEX by_status ON leads(status,lastSubmittedAt);
CREATE INDEX by_owner ON leads(owner,status);
CREATE INDEX by_time ON leads(lastSubmittedAt);
CREATE INDEX by_next ON leads(nextFollow);

CREATE TABLE lead_activities (
 id INTEGER PRIMARY KEY, leadId TEXT NOT NULL REFERENCES leads(id) ON DELETE CASCADE,
 operator TEXT NOT NULL, content TEXT NOT NULL, createdAt INTEGER NOT NULL
);
CREATE INDEX history ON lead_activities(leadId,id);
CREATE TABLE lead_submissions (
 requestId TEXT PRIMARY KEY NOT NULL, leadId TEXT NOT NULL REFERENCES leads(id) ON DELETE CASCADE,
 source TEXT NOT NULL, description TEXT NOT NULL, createdAt INTEGER NOT NULL,
 privacyVersion TEXT
);
CREATE INDEX submissions ON lead_submissions(leadId);

CREATE TABLE lead_views (
 id INTEGER PRIMARY KEY, leadId TEXT NOT NULL REFERENCES leads(id) ON DELETE CASCADE,
 operator TEXT NOT NULL, createdAt INTEGER NOT NULL
);
CREATE INDEX views_by_lead ON lead_views(leadId,createdAt);
