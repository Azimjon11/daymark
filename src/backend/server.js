// birinchi ish - express ni tortish, port ni env dan olish, listen() funcction yordamida serverni ishga turshirish, 
// package.json faylida dev command uchun server.js ni ishga tushurishni aytish 
import express from 'express'
import path, {dirname} from 'path'
import { fileURLToPath } from 'url'
const app = express()

const PORT = process.env.PORT || 5003
app.use(express.json())
// get the file from module
const __filename = fileURLToPath(import.meta.url)
// get directory
const __dirname = dirname(__filename)

app.get('/api/health', (req, res)=>{
    res.send({message:'habit is working'})
})

app.listen(PORT, ()=>{
    console.log(`Server has started on port:${PORT}`)
})
