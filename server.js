const http = require('http');

const { MongoClient, ObjectId } = require('mongodb');


const uri = "mongodb+srv://ilgizo:ilgiz12345@cluster0.5qfkhvq.mongodb.net/?appName=Cluster0";


const client = new MongoClient(uri);
let productsCollection; 

const sendResponse = (res, statusCode, data) => {
    res.writeHead(statusCode, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(data));
};

const getRequestBody = (req) => {
    return new Promise((resolve, reject) => {
        let body = '';
        req.on('data', chunk => { body += chunk.toString(); });
        req.on('end', () => { resolve(body ? JSON.parse(body) : {}); });
    });
};


const server = http.createServer(async (req, res) => {
    const urlParts = req.url.split('/');
    const resource = urlParts[1];
    const id = urlParts[2];

    if (resource !== 'products') {
        return sendResponse(res, 404, { message: 'Маршрут не найден' });
    }

    switch (req.method) {
        
        case 'GET':
            if (id) {
                try {
                   
                    const product = await productsCollection.findOne({ _id: new ObjectId(id) });
                    if (product) sendResponse(res, 200, product);
                    else sendResponse(res, 404, { message: 'Продукт не найден' });
                } catch (err) {
                    sendResponse(res, 400, { message: 'Неверный формат ID' });
                }
            } else {
                
                const products = await productsCollection.find().toArray();
                sendResponse(res, 200, products);
            }
            break;

        
        case 'POST':
            try {
                const bodyPost = await getRequestBody(req);
               
                const result = await productsCollection.insertOne(bodyPost);
                sendResponse(res, 201, { message: 'Создано', _id: result.insertedId, ...bodyPost });
            } catch (error) {
                sendResponse(res, 500, { message: 'Ошибка сервера' });
            }
            break;

      
        case 'PUT':
            if (id) {
                try {
                    const bodyPut = await getRequestBody(req);
                   
                    const result = await productsCollection.updateOne(
                        { _id: new ObjectId(id) },
                        { $set: bodyPut }
                    );
                    if (result.matchedCount > 0) sendResponse(res, 200, { message: 'Обновлено' });
                    else sendResponse(res, 404, { message: 'Продукт не найден' });
                } catch (error) {
                    sendResponse(res, 400, { message: 'Неверный формат ID или данные' });
                }
            } else {
                sendResponse(res, 400, { message: 'Нужно указать ID' });
            }
            break;

        
        case 'DELETE':
            if (id) {
                try {
                    
                    const result = await productsCollection.deleteOne({ _id: new ObjectId(id) });
                    if (result.deletedCount > 0) sendResponse(res, 200, { message: 'Удалено' });
                    else sendResponse(res, 404, { message: 'Продукт не найден' });
                } catch (error) {
                    sendResponse(res, 400, { message: 'Неверный формат ID' });
                }
            } else {
                sendResponse(res, 400, { message: 'Нужно указать ID' });
            }
            break;

        default:
            sendResponse(res, 405, { message: 'Метод не разрешен' });
            break;
    }
});


async function startApp() {
    try {
        await client.connect();
        console.log('✅ Подключено к MongoDB Atlas!');
        
        
        const db = client.db('shopDB');
        productsCollection = db.collection('products');

        const PORT = 3000;
        server.listen(PORT, () => {
            console.log(`🚀 Сервер запущен на http://localhost:${PORT}`);
        });
    } catch (error) {
        console.error('❌ Ошибка подключения к БД:', error);
    }
}

startApp();