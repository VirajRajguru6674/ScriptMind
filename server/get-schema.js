const mysql = require('mysql2/promise');
const { getDbConfig } = require('./dbConfig');

async function getSchema() {
    const connection = await mysql.createConnection(getDbConfig());

    try {
        const [tables] = await connection.query('SHOW TABLES');

        for (const table of tables) {
            const tableName = Object.values(table)[0];
            const [createTable] = await connection.query(`SHOW CREATE TABLE ${tableName}`);
            console.log(createTable[0]['Create Table']);
            console.log('\n');
        }
    } catch (error) {
        console.error('Error:', error);
    } finally {
        await connection.end();
    }
}

getSchema();
