const express = require("express")
const fs = require("fs")
const budgetRouter = require("./routes/budget.js")
let actual = require('@actual-app/api');

const app = express()

const config = {
    serverURL: process.env.ACTUAL_URL,
    port: process.env.PORT,
    actualPassword: process.env.ACTUAL_PASSWORD,
    apiKey: process.env.API_KEY
}

//========================================================================================

function authenticate(req, resp, next)
{
    if (req.headers.authorization === `Bearer ${config.apiKey}`)
        next()
    else
        resp.sendStatus(401)
}

app.use(authenticate)

//========================================================================================

app.get("/health", (req, resp) =>
{
    resp.sendStatus(200)
})

//========================================================================================

//Mount router to root
app.use("/budgets/:budgetId", budgetRouter)

//========================================================================================

app.get("/budgets", express.json(), async (req, resp)=>{
    try {
        let data = await actual.getBudgets()
        resp.status(200).send(data)
    }
    catch (error)
    {
        console.error(error)
        resp.status(500).send(error)
    }
})

//Run server
//==============================================================================
app.listen(config.port, async()=>{
    console.log("Initializing...")
    await actual.init({
        serverURL: config.serverURL,
        password: config.actualPassword,
    })

    console.log("Ready")
})
