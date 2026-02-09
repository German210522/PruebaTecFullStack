const express = require('express');
const cors = require('cors');
const pool = require('./db');

const app = express();
const PORT = 3000;

app.use(cors());
app.use(express.json());

// Validaciones
const validateColaborador = (data) => {
    const { nombre, apellido, edad } = data;
    if (!nombre || !apellido || !edad) return { valid: false, msg: 'Nombre, Apellido y Edad obligatorios' };
    if (Number(edad) <= 0) return { valid: false, msg: 'Edad debe ser mayor a 0' };
    return { valid: true };
};

// Rutas
app.get('/colaborador', async (req, res) => {
    try {
        const result = await pool.query('SELECT * FROM COLABORADOR ORDER BY IDCOLABORADOR ASC');
        res.json(result.rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/colaborador', async (req, res) => {
    const val = validateColaborador(req.body);
    if (!val.valid) return res.status(400).json({ error: val.msg });

    const { nombre, apellido, direccion, edad, profesion, estadocivil } = req.body;
    try {
        const query = 'INSERT INTO COLABORADOR (NOMBRE, APELLIDO, DIRECCION, EDAD, PROFESION, ESTADOCIVIL) VALUES ($1, $2, $3, $4, $5, $6) RETURNING *';
        const result = await pool.query(query, [nombre, apellido, direccion, edad, profesion, estadocivil]);
        res.status(201).json(result.rows[0]);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.put('/colaborador/:id', async (req, res) => {
    const { id } = req.params;
    const { nombre, apellido, direccion, edad, profesion, estadocivil } = req.body;
    try {
        const query = 'UPDATE COLABORADOR SET NOMBRE=$1, APELLIDO=$2, DIRECCION=$3, EDAD=$4, PROFESION=$5, ESTADOCIVIL=$6 WHERE IDCOLABORADOR=$7 RETURNING *';
        const result = await pool.query(query, [nombre, apellido, direccion, edad, profesion, estadocivil, id]);
        if (result.rowCount === 0) return res.status(404).json({ message: 'No encontrado' });
        res.json(result.rows[0]);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.delete('/colaborador/:id', async (req, res) => {
    try {
        const result = await pool.query('DELETE FROM COLABORADOR WHERE IDCOLABORADOR = $1', [req.params.id]);
        if (result.rowCount === 0) return res.status(404).json({ message: 'No encontrado' });
        res.json({ message: 'Eliminado correctamente' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.listen(PORT, () => console.log(`Backend corriendo en puerto ${PORT}`));