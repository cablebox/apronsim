CREATE TABLE attempts (id TEXT PRIMARY KEY, started INTEGER NOT NULL, airport TEXT NOT NULL, gate TEXT NOT NULL, challenge TEXT NOT NULL, used INTEGER DEFAULT 0);
--> statement-breakpoint
CREATE INDEX expiry ON attempts(started);
--> statement-breakpoint
CREATE TABLE records (challenge TEXT NOT NULL, airport TEXT NOT NULL, gate TEXT NOT NULL, errors INTEGER NOT NULL, precision INTEGER NOT NULL, time INTEGER NOT NULL, gap INTEGER NOT NULL, PRIMARY KEY(challenge,airport,gate));
--> statement-breakpoint
CREATE INDEX ranking ON records(challenge,errors,precision DESC,time);
--> statement-breakpoint
CREATE TABLE rate (bucket TEXT PRIMARY KEY, count INTEGER NOT NULL, expires INTEGER NOT NULL);
