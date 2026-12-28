CREATE TABLE lead_notifications (
 requestId TEXT PRIMARY KEY NOT NULL REFERENCES lead_submissions(requestId) ON DELETE CASCADE,
 leadId TEXT NOT NULL REFERENCES leads(id) ON DELETE CASCADE,
 recipient TEXT NOT NULL,
 repeated INTEGER NOT NULL,
 status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','sending','sent','failed')),
 attempts INTEGER NOT NULL DEFAULT 0,
 nextAttempt INTEGER NOT NULL,
 lastError TEXT,
 messageId TEXT,
 createdAt INTEGER NOT NULL,
 sentAt INTEGER
);
CREATE INDEX due_notifications ON lead_notifications(nextAttempt) WHERE status IN ('pending','sending');
CREATE INDEX notifications_by_lead ON lead_notifications(leadId);
