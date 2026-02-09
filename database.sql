Ejecuta el siguiente script SQL en tu gestor favorito (**MySQL Workbench** o **DBeaver**):

```sql
CREATE DATABASE IF NOT EXISTS TEST;
USE TEST;

-- Tabla de Colaboradores
CREATE TABLE colaborador (
  idcolaborador INT AUTO_INCREMENT PRIMARY KEY,
  nombre VARCHAR(100), apellido VARCHAR(100),
  direccion VARCHAR(255), edad INT,
  profesion VARCHAR(100), estadocivil VARCHAR(50)
);

-- Tabla de Usuarios (Sistema Login)
CREATE TABLE usuarios (
  id INT AUTO_INCREMENT PRIMARY KEY,
  username VARCHAR(50) UNIQUE NOT NULL,
  password VARCHAR(100) NOT NULL
);

-- CREACIÓN DEL SUPER ADMIN (Usuario: admin / Clave: 123456)
INSERT INTO usuarios (username, password) VALUES ('admin', '123456');