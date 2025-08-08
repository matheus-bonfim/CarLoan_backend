import express from 'express';
import cors from 'cors';
import jwt from 'jsonwebtoken';
import bodyParser from 'body-parser';
import { getLoans, insertNewLoan, insertNewCar, listCars, verifyLogin, removeCar, loanCar } from "./datab.js";


const HTTP_PORT = 2015

export function createServer(){

    const app = express();
    const corsOptions = {
        origin: '*',
        methods: ['GET', 'POST']
    }
    app.use(cors(corsOptions));

    app.use(express.json({type: 'application/json'}));
    app.use(bodyParser.json());

    const SECRET = 'segredinho123';

    function app_post(path, func){
        app.post(path, async (req, res) => {
            console.log(req.body);
            const res_db = await func(req.body);
            if(res_db){
                res.status(200).json(res_db);
            }
            else{
                res.status(500);
            }
        })
    }

    app.post('/api/login', async (req, res) => {
        //console.log(req.body);
        //const  username = req.body.username;
        //const password = req.body.password;
        const { username, password } = req.body;
        const [res_db] = await verifyLogin(username, password);

        if (res_db) {
            const token = jwt.sign({ username: username, role: res_db.level }, SECRET, { expiresIn: '1h' });
            res.json({ token });
        } else {
            res.status(401).json({ message: 'Credenciais inválidas' });
        }
    });

    app.get('/api/activeLoans', async (req, res) => {
        const res_db = await getLoans(true);
        res.status(200).json(res_db);
    })
    
    function checkToken(req, permission){
        const auth = req.headers.authorization;
        if (!auth) return 'no token';

        try {
            const token = auth.split(' ')[1];
            const decoded = jwt.verify(token, SECRET);
            if(permission){
                if(decoded.role !== 'admin'){
                    return {msg: 'permission denied', data: {role: decoded.role, username: decoded.username}};
                }
            }
            return {msg: 'permission accepted', data: {role: decoded.role, username: decoded.username}};
        }
        catch (err) {
            return {msg: 'invalid token', data: {role: null, username: null}};
        }
    }

    async function checkTokenAndProceed(req, res, func, permission=false){
        const auth = req.headers.authorization;
        if (!auth) return res.status(403).json({message: 'Sem token'});

        try {
            const token = auth.split(' ')[1];
            const decoded = jwt.verify(token, SECRET);
            if(permission){
                if(decoded.role !== 'admin'){
                    return res.status(403).json({message: "Permissão negada"});
                }
            }
            const res_db = await func(req.body);
            if(res_db){
                res.status(200).json(res_db);
            }
            else{
                res.status(500);
            }
        }
        catch (err) {
            res.status(403).json({ message: 'Token inválido'});
        }
    }

    app.post('/api/insertNewCar', async (req, res) => {

        checkTokenAndProceed(req, res, insertNewCar, true);
    });

    app.post('/api/insertNewLoan', async (req, res) => {
        const auth = req.headers.authorization;
        if (!auth) return res.status(403).json({message: 'Sem token'});

        try {
            const token = auth.split(' ')[1];
            jwt.verify(token, SECRET);
            const res_db = await insertNewLoan(req.body);
            if(res_db){
                res.status(200).json(res_db);
            }
            else{
                res.status(500);
            }
        }
        catch (err) {
            res.status(401).json({ message: 'Token inválido'});
        }
    })

    //app_post('/api/insertNewLoan', insertNewLoan);

    

    app.get('/api/listCars', async (req, res) => {
        let av = req.query.available === 'true' ? true : false;
        const res_db = await listCars(av);
        res.status(200).json(res_db);
    });

    app.get('/api/removeCar', async (req, res) => {
        const res_check = checkToken(req, true);
        if (res_check.msg === 'permission accepted'){
            const res_db = await removeCar(req.query.id);
            if (res_db) res.status(200).json({message: "Carro excluido"});
            else res.status(500).json({message: "Falha no servidor"});
        }
        else res.status(403).json({message: res_check});
    })

    app.get('/api/loanCar', async (req, res) => {
        const res_check = checkToken(req, false);
        if (res_check.msg === 'permission accepted'){
            const username = res_check.username;
            const idCar = req.params.idCar;
            const resp = loanCar(username, idCar, null, null);
            if (resp === 3) return res.status(500).json({message: "Falha no servidor"});
            const  msgs = ['Usuário já tem carro emprestado', 'Sucesso', 'Carro indisponível'];
            res.status(202).json({message: msgs[resp]});
        }
        else res.status(403).json({message: res_check.msg})
    })

    app.get('/api/returnCar', async (req, res) => {
        const res_check = checkToken(req, false);
        if (res_check.msg === 'permission accepted'){
            const username = res_check.username;
            const idCar = req.params.idCar;
        }
    })
    
    return app;

}

const serverHTTP = createServer();
const procSHttp = serverHTTP.listen(HTTP_PORT, () => {
      console.log(`\n Server HTTP rodando em http://localhost:${HTTP_PORT}`);
    });