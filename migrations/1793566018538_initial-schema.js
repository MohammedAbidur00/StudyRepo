const fs = require('fs');
const path = require('path');

exports.up = (pgm) => {
    const schemaPath = path.join(__dirname, '..', 'schema.sql');

    let schema = fs.readFileSync(schemaPath, 'utf8');

    // Remove psql-only commands from the PostgreSQL dump
    schema = schema.replace(/^\\(?:un)?restrict\b.*$/gm, '');

    // Execute the existing schema
    pgm.sql(schema);
};

exports.down = () => {
    throw new Error(
        'The initial schema migration cannot be automatically reversed.'
    );
};