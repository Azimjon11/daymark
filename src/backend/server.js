// birinchi ish - express ni tortish, port ni env dan olish, listen() funcction yordamida serverni ishga turshirish, 
// package.json faylida dev command uchun server.js ni ishga tushurishni aytish 
import express from 'express'
const app = express()

const PORT = process.env.PORT || 5003
console.log('hello world')
app.get('/', (req, res)=>{
    res.sendFile
})
app.listen(()=>{
    console.log(`Server has started on port:${PORT}`)
})