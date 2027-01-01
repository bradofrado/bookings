// Unit tests have no database. Without the address, importing lib/db throws
// instead of connecting to whatever the shell happens to point at.
delete process.env.POSTGRES_URL;
