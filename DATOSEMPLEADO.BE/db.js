const mysql = require('mysql2/promise');

// Configuración de la conexión
const pool = mysql.createPool({
    host: 'localhost',
    user: 'root',        
    password: 'German7@',
    database: 'TEST',
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
});

console.log("Conectando a MySQL...");

module.exports = pool;