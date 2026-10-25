import {express} from 'express'
import {bcrypt} from 'bcryptjs'
import jwt from "jsonwebtoken";
import db from "../db.js";
const router = express.Router();

router.get('/', (req, res)=>{
    const getAllTodos = db.prepare(`SELECT * FROM habits where user_id =?`).all(req.user)
})