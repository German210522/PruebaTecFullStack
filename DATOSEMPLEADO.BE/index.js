const express = require('express');
const mysql = require('mysql2');
const cors = require('cors');
const bodyParser = require('body-parser');
const jwt = require('jsonwebtoken'); 

const app = express();
app.use(cors());
app.use(bodyParser.json());

// --- CONFIGURACIÓN ---
// Llave maestra para firmar tokens
const SECRET_KEY = 'mi_secreto_super_seguro_y_secreto'; 

// --- CONEXIÓN BD ---
const connection = mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: 'German7@',
    database: 'TEST'
});

connection.connect(error => {
    if (error) throw error;
    console.log('✅ Conectado a MySQL exitosamente');
});

// --- 🛡️ MIDDLEWARE DE SEGURIDAD (El Portero) ---
const verificarToken = (req, res, next) => {
    // Obtenemos el token del encabezado "Authorization"
    const bearerHeader = req.headers['authorization'];

    if (typeof bearerHeader !== 'undefined') {
        const bearer = bearerHeader.split(' ');
        const token = bearer[1];
        
        // Verificar si el token es válido
        jwt.verify(token, SECRET_KEY, (err, authData) => {
            if (err) {
                res.sendStatus(403); 
            } else {
                req.authData = authData;
                next(); // Pasa, amigo
            }
        });
    } else {
        // No autorizado (No trajo token)
        res.sendStatus(401); 
    }
};

// --- RUTAS PÚBLICAS ---

// 1. LOGIN (Entregar Token)
app.post('/login', (req, res) => {
    const { username, password } = req.body;
    const query = 'SELECT * FROM usuarios WHERE username = ? AND password = ?';

    connection.query(query, [username, password], (err, results) => {
        if (err) return res.status(500).send(err);
        
        if (results.length > 0) {
            // Usuario encontrado, generamos el Token
            const user = { id: results[0].id, username: results[0].username };
            // El token expira en 2 horas (2h)
            jwt.sign({ user }, SECRET_KEY, { expiresIn: '2h' }, (err, token) => {
                res.json({ token });
            });
        } else {
            res.status(401).json({ message: 'Usuario o contraseña incorrectos' });
        }
    });
});

// --- RUTAS PROTEGIDAS (Requieren verificarToken) ---

// LEER (GET)
app.get('/colaborador', verificarToken, (req, res) => {
    const sql = 'SELECT * FROM colaborador';
    connection.query(sql, (err, results) => {
        if (err) throw err;
        res.json(results);
    });
});

// CREAR (POST)
app.post('/colaborador', verificarToken, (req, res) => {
    const { nombre, apellido, direccion, edad, profesion, estadocivil } = req.body;
    const sql = 'INSERT INTO colaborador (nombre, apellido, direccion, edad, profesion, estadocivil) VALUES (?, ?, ?, ?, ?, ?)';
    connection.query(sql, [nombre, apellido, direccion, edad, profesion, estadocivil], (err, result) => {
        if (err) return res.status(500).send(err);
        res.send('Colaborador agregado');
    });
});

// ACTUALIZAR (PUT)
app.put('/colaborador/:id', verificarToken, (req, res) => {
    const { id } = req.params;
    const { nombre, apellido, direccion, edad, profesion, estadocivil } = req.body;
    const sql = 'UPDATE colaborador SET nombre=?, apellido=?, direccion=?, edad=?, profesion=?, estadocivil=? WHERE idcolaborador=?';
    connection.query(sql, [nombre, apellido, direccion, edad, profesion, estadocivil, id], (err, result) => {
        if (err) return res.status(500).send(err);
        res.send('Colaborador actualizado');
    });
});

// ELIMINAR (DELETE)
app.delete('/colaborador/:id', verificarToken, (req, res) => {
    const { id } = req.params;
    const sql = 'DELETE FROM colaborador WHERE idcolaborador=?';
    connection.query(sql, [id], (err, result) => {
        if (err) return res.status(500).send(err);
        res.send('Colaborador eliminado');
    });
});

// --- ARRANCAR SERVIDOR ---
const PORT = 3000;
app.listen(PORT, () => {
    console.log(`🚀 Servidor SEGURO corriendo en puerto ${PORT}`);
});