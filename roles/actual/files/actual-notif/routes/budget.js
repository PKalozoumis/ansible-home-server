const express = require("express")
const fs = require("fs")
let actual = require('@actual-app/api');
const { randomUUID } = require('crypto');

const config = {
    serverURL: process.env.ACTUAL_URL,
    port: process.env.PORT,
    actualPassword: process.env.ACTUAL_PASSWORD,
    apiKey: process.env.API_KEY
}

const payeeToCategoryName = JSON.parse(fs.readFileSync("mapping.json", "utf-8"))

//Create router that will handle budgets
//---------------------------------------------------------------------------------
const budgetRouter = express.Router({mergeParams: true})

budgetRouter.use(async (req, resp, next)=>{

    try {
        await actual.downloadBudget(req.params.budgetId, config.actualPassword)
        next()
    }
    catch (error)
    {
        console.error(error)
        resp.status(500).send(error)
    }
})

//See all transactions
//---------------------------------------------------------------------------------

budgetRouter.get("/accounts/:accountId/transactions", async (req, resp) =>
{
    try{
        let data = await actual.getTransactions(req.params.accountId, "2020-01-01", "2027-01-01")
        
        resp.status(200).send(data)
    }
    catch (error)
    {
        console.error(error)
        resp.status(500).send(error)
    }

})

//Assign category to payee
//---------------------------------------------------------------------------------
budgetRouter.put("/accounts/:accountId/assign-category-to-payee", express.json(), async (req, resp) => {

    try {
        let categoryData = await actual.getCategories()
        const categoryIdToName = Object.fromEntries(categoryData.map(category => [category.id, category.name]))

        const chosenCategory = categoryIdToName[req.body.category_id]
        
        //Update the payeeToCategoryName mapping file
        payeeToCategoryName[req.body.payee] = chosenCategory

        fs.writeFileSync("mapping.json", JSON.stringify(payeeToCategoryName, null, '\t'))

        //Assign a category to the new transaction
        await actual.updateTransaction(req.body.transaction_id, {category: req.body.category_id, imported_id: req.body.transaction_id})
	await actual.sync()
        resp.sendStatus(200)
    }
    catch(error)
    {
        console.error(error)
        resp.sendStatus(500)
    }
    
})

//---------------------------------------------------------------------------------

async function notificationHandler(notif)
{

    async function defaultPostMatch(sign, fields) {

        fields.price = Math.round((sign*100)*(Number(fields.price.replace(",", ".")).toFixed(2)))

        if (fields.currency === "USD")
        {
            const res = await fetch("https://api.frankfurter.dev/v2/rate/usd/eur");
            const { rate } = await res.json();

            fields.price = Math.round(rate*fields.price)
        }

        return fields
    }

    let mapping = {
        "Αγορά/Πληρωμή σε POS": {
            pattern: new RegExp("Κάνατε αγορά/πληρωμή (?<price>[\\d,]+) (?<currency>EUR|USD) στην εταιρεία (?<payee>[\\w\\d\\*\\.\\s]+) με την κάρτα (?<card>[\\d\\s\\*]+) (?<date>(?<day>\\d{2})/(?<month>\\d{2})/(?<year>\\d{4})), (?<time>\\d{2}:\\d{2})"),
            postMatch: defaultPostMatch.bind(this, -1)
        },
        "Πίστωση στην κάρτα": {
            pattern: new RegExp("Έγινε πίστωση (?<price>[\\d,]+) (?<currency>EUR|USD) στην κάρτα (?<card>[\\d\\s\\*]+) από την εταιρεία (?<payee>[\\w\\d\\*\\.\\s]+) (?<date>(?<day>\\d{2})/(?<month>\\d{2})/(?<year>\\d{4})), (?<time>\\d{2}:\\d{2})"),
            postMatch: defaultPostMatch.bind(this, +1)
        },
        "INCOMING ORDER": {
            pattern:  new RegExp("Your account (?<card>[\\d\\s\\*]+) was credited with (?<price>[\\d\\.]+) EUR"),
            postMatch: async (fields) => {

                let currentDate = new Date()

                fields.payee = "IRIS"
                fields.price = Math.round(100*(Number(fields.price.replace(",", ".")).toFixed(2)))
                fields.day = String(currentDate.getDate()).padStart(2, "0")
                fields.month = String(currentDate.getMonth()+1).padStart(2, "0")
                fields.year = String(currentDate.getFullYear())
                fields.time = `${String(currentDate.getHours()).padStart(2, "0")}:${String(currentDate.getMinutes()).padStart(2, "0")}`

                return fields
            }
        },
        "Αγορά/Πληρωμή e-commerce": {
            pattern: new RegExp("Κάνατε αγορά/πληρωμή ηλεκτρονικά (?<price>[\\d,]+) (?<currency>EUR|USD) με την κάρτα (?<card>[\\d\\s\\*]+) στην εταιρεία (?<payee>[\\w\\d\\*\\.\\s]+) (?<date>(?<day>\\d{2})/(?<month>\\d{2})/(?<year>\\d{4})), (?<time>\\d{2}:\\d{2})"),
            postMatch: defaultPostMatch.bind(this, -1)
        },
        "Ανάληψη Μετρητών ή Cash advance σε ATM": {
            pattern: new RegExp("Κάνατε ανάληψη (?<price>[\\d,]+) (?<currency>EUR|USD) με την κάρτα (?<card>[\\d\\s\\*]+) μέσω ATM (?<payee>[\\w\\d\\*\\.\\s]+) (?<date>(?<day>\\d{2})/(?<month>\\d{2})/(?<year>\\d{4})), (?<time>\\d{2}:\\d{2})"),
            postMatch: defaultPostMatch.bind(this, -1)
        }
    }

    let notifType = mapping[notif.title]

    if (notifType !== undefined)
    {
        let dields = notif.text.match(notifType.pattern)?.groups
        return await notifType.postMatch(dields)
    }

    //Unknown transaction type
    return undefined
}

//Make transaction
//---------------------------------------------------------------------------------
budgetRouter.post("/accounts/:accountId/add-transaction", express.json(), async (req, resp)=>{
    notif = req.body

    console.log(`Received the following notification from client:\n${JSON.stringify(notif, null, '\t')}`)

    const fields = await notificationHandler(notif)

    console.log(fields)

    //Unknown transaction type
    if (fields === undefined)
    {
        resp.status(500)
        resp.send("Unknown transaction type")
        return;
    }

    try{
        //Map category names to ids
        let categoryData = await actual.getCategories()
        const categoryNameToId = Object.fromEntries(categoryData.map(category => [category.name, category.id]))

        //Get category id from its name
        //If no category can be resolved, tell the client to choose a category for this payee
        //------------------------------------------------------------------------------------
        const categoryName = categoryNameToId[payeeToCategoryName[fields.payee]]
        const transactionId = randomUUID()

        console.log(`Generated id ${transactionId}`)

        const res = await actual.addTransactions(req.params.accountId, [{
            id: transactionId,
            imported_id: transactionId,
            account: req.params.accountId,
            date: `${fields.year}-${fields.month}-${fields.day}`,
            amount: fields.price,
            payee_name: fields.payee.toLowerCase().replace(/\b\w/g, c => c.toUpperCase()),
            category: categoryName //Can be undefined
        }])

        console.log(`This is kabuuris result: ${JSON.stringify(res, null, "\t")}`)
        
        await actual.sync()
        resp.status(201)

        //Get category names and ids for the client, so that one can be chosen
        //------------------------------------------------------------------------------------
        if (categoryName === undefined)
        {
            //BEWARE: The client needs the actual id, NOT the imported id to update the category later
            let toSend = {
                transaction_id: transactionId,
                category_exists: false,
                category_names: categoryData.map(category => category.name),
                category_ids: Object.fromEntries(categoryData.map((category, index) => [index, category.id])),
                payee_name: fields.payee
            }

            console.log(`Sending the following to the client:\n${JSON.stringify(toSend, null, '\t')}`)
            
            resp.send(toSend)
        }
        else
        {
            resp.send({category_exists: true})
        }
    }
    catch (error)
    {
        console.error(error)
        resp.sendStatus(500)
    }
})

budgetRouter.get("/categories", express.json(), async (req, resp)=>{
    try {
        let data = await actual.getCategories()
        resp.status(200).send(data)
    }
    catch (error)
    {
        console.error(error)
        resp.status(500).send(error)
    }
})

budgetRouter.get("/category-groups", express.json(), async (req, resp)=>{
    try {
        let data = await actual.getCategoryGroups()
        resp.status(200).send(data)
    }
    catch (error)
    {
        console.error(error)
        resp.status(500).send(error)
    }
})

budgetRouter.get("/payees", express.json(), async (req, resp)=>{
    try {
        let data = await actual.getPayees()
        resp.status(200).send(data)
    }
    catch (error)
    {
        console.error(error)
        resp.status(500).send(error)
    }
})


budgetRouter.get("/payee-names", express.json(), async (req, resp)=>{
    try {
        let data = await actual.getPayees()
        let payeeNames = data.map((payee)=>payee.name)
        resp.status(200).send(payeeNames)
    }
    catch (error)
    {
        console.error(error)
        resp.status(500).send(error)
    }
})


module.exports = budgetRouter
