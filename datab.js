import mysql from 'mysql2/promise';
import { poolDBConfig } from './config.js'

const pool = mysql.createPool(poolDBConfig);

export async function verifyLogin(login, password){
  const query = 'SELECT level FROM users WHERE login = ? AND password = ?';
  try{
    const [res] = await pool.query(query, [login, password])
    return res;
  }
  catch(err){
    console.log("erro: "+err);
    return null;
  }

}
async function a(){
  const [res] = await verifyLogin('admin', '1234');
  console.log(res);
}

//a();

export async function query_db(query_str, params){
  
  try{
      const [response] = await pool.query(query_str, params);
      return response;
    }
  
  catch(err){
    console.log("erro: "+err);
    return null;
  }
}

export async function getLoans(ativo=false){
    let query = 'SELECT carros.apelido, ficha.nomeResponsavel, ficha.fromDate, ficha.toDate FROM ficha INNER JOIN carros ON ficha.idCarro = carros.id';
    if (ativo) query += ' WHERE ficha.ativo = ?';
    return await query_db(query, [ativo]);
}

export async function insertNewLoan(data){
    let query_str = 'INSERT INTO ficha (idCarro, nomeResponsavel, fromDate, toDate, ativo) VALUES (?, ?, ?, ?, ?)';
    return await query_db(query_str, [data.idCarro, data.nomeResponsavel, data.fromDate, data.toDate, true]);
}

export async function listCars(available){
    let query_str = 'SELECT * FROM carros';
    if (available) query_str += ' WHERE disponivel = ?';
    return await query_db(query_str, [available]);
}

export async function insertNewCar(data){
    let query_str = 'INSERT INTO carros (apelido, modelo, marca, ano, cor, disponivel) VALUES (?, ?, ?, ?, ?, ?)';
    return await query_db(query_str, [data.apelido, data.modelo, data.marca, data.ano, data.cor, true]);
}

export async function removeCar(id){
    const query_str = 'DELETE FROM carros WHERE id = ?';
    return await query_db(query_str, [id]);
}

export async function loanCar(username, idCar, fromDate, toDate){

    try{
      let query_str = 'SELECT id, name FROM users WHERE login = ?';
      let [data] = await query_db(query_str, [username]);

      query_str = 'SELECT 1 FROM ficha WHERE idUser = ?';
      let [res_db] = await query_db(query_str, [data.id]);
      if(res_db) return 0; //usuario ja esta com carro alugado
      // checa se o carro ta disponivel 
      query_str = 'SELECT disponivel FROM carros WHERE id = ?';
      [res_db] = await query_db(query_str, [idCar]);
      if (res_db?.disponivel) {
        query_str = 'INSERT INTO ficha (idCarro, nomeResponsavel, fromDate, toDate, ativo, idUser) VALUES (?, ?, ?, ?, ?, ?)'
        await query_db(query_str, [idCar, data.name, fromDate, toDate, true, data.id]);
        query_str = 'UPDATE carros SET disponivel = ? WHERE id = ?';
        await query_db(query_str, [0, idCar]);
        return 1 // carro adicionado
      }
      return 2; // carro indisponivel
    }
    catch (err) {
      console.log(err);
      return 3 
    }
}

export async function returnCar(username)

//loanCar('user1', 1, null, null);
