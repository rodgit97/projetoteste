const express = require('express');
const mysql = require('mysql2');
const app= express();
const port = 3000;

const connection = mysql.createConnection({
    host:"localhost",
    user:"root",
    password:"",
    database:"projetoteste",
});

connection.connect((err)=>{
    if (err) {
        console.error('Erro ao conectar a base de dados:', err.message);
        return;
    }
    console.log('Conexão bem-sucedida a base de dados MySQL!'); 

});

