/* =========================================
   SERVER READY FIXED FINAL
========================================= */

const express = require('express');
const http = require('http');
const path = require('path');
const fs = require('fs');
const multer = require('multer');
const { Server } = require('socket.io');

const app = express();

const server = http.createServer(app);

const io = new Server(server,{
    cors:{
        origin:"*"
    }
});

// ===============================
// Drivers Online
// ===============================

const driversSockets = {};

/* =========================================
   PORT
========================================= */

const PORT = process.env.PORT || 3000;

/* =========================================
   FOLDERS
========================================= */

const uploadsDir =
path.join(__dirname,'uploads');

const soundsDir =
path.join(__dirname,'sounds');

if(!fs.existsSync(uploadsDir)){
    fs.mkdirSync(uploadsDir);
}

if(!fs.existsSync(soundsDir)){
    fs.mkdirSync(soundsDir);
}

/* =========================================
   DATABASE FILES
========================================= */

const ordersFile =
path.join(__dirname,'orders.json');

if(!fs.existsSync(ordersFile)){

    fs.writeFileSync(
        ordersFile,
        JSON.stringify([],null,2)
    );

}

/* ===== SERVICES FILE ===== */

const servicesFile =
path.join(__dirname,'services.json');

if(!fs.existsSync(servicesFile)){

    fs.writeFileSync(
        servicesFile,
        JSON.stringify([],null,2)
    );

}

/* =========================================
   MIDDLEWARE
========================================= */

app.use(express.json({
    limit:'50mb'
}));

app.use(express.urlencoded({
    extended:true,
    limit:'50mb'
}));

/* =========================================
   STATIC FILES
========================================= */

/* ===== PUBLIC ===== */

app.use(
    express.static(
        path.join(__dirname,'public')
    )
);

/* ===== ROOT ===== */

app.use(express.static(__dirname));

/* ===== UPLOADS ===== */

app.use(
    '/uploads',
    express.static(uploadsDir)
);

/* ===== SOUNDS ===== */

app.use(
    '/sounds',
    express.static(soundsDir)
);

/* ===== LEAFLET FIX ===== */

app.use(
    '/leaflet',
    express.static(
        path.join(
            __dirname,
            'node_modules',
            'leaflet',
            'dist'
        )
    )
);

/* =========================================
   STORAGE
========================================= */

const storage = multer.diskStorage({

    destination:(req,file,cb)=>{

        cb(null,uploadsDir);

    },

    filename:(req,file,cb)=>{

        const unique =
        Date.now() +
        '_' +
        Math.floor(Math.random()*999999);

        cb(
            null,
            unique +
            path.extname(file.originalname)
        );
    }
});

const upload = multer({

    storage,

    limits:{
        fileSize:20 * 1024 * 1024
    }

});

/* =========================================
   FUNCTIONS
========================================= */

function readOrders(){

    try{

        const data =
        fs.readFileSync(
            ordersFile,
            'utf8'
        );

        return JSON.parse(data || '[]');

    }catch(err){

        console.log(err);

        return [];
    }
}

function saveOrders(data){

    fs.writeFileSync(
        ordersFile,
        JSON.stringify(data,null,2)
    );
}

/* =========================================
   SERVICES FUNCTIONS
========================================= */

function readServices(){

    try{

        return JSON.parse(

            fs.readFileSync(
                servicesFile,
                'utf8'
            ) || '[]'

        );

    }catch{

        return [];

    }

}

function saveServices(data){

    fs.writeFileSync(

        servicesFile,

        JSON.stringify(
            data,
            null,
            2
        )

    );

}

/* =========================================
   HOME
========================================= */

app.get('/',(req,res)=>{

    res.sendFile(
        path.join(
            __dirname,
            'index.html'
        )
    );

});

app.get('/admin',(req,res)=>{

    res.sendFile(
        path.join(
            __dirname,
            'admin.html'
        )
    );

});

/* =========================================
   GET ORDERS
========================================= */

app.get('/get-orders',(req,res)=>{

    try{

        const orders = readOrders();

        res.json(orders);

    }catch(err){

        console.log(err);

        res.status(500).json({
            success:false
        });

    }

});

/* =========================================
   API ORDERS
========================================= */

app.get('/api/orders',(req,res)=>{

    try{

        const orders = readOrders();

        res.json(orders);

    }catch(err){

        console.log(err);

        res.status(500).json({
            success:false
        });

    }

});

/* =========================================
   CREATE ORDER
========================================= */

app.post(

'/api/order',

upload.fields([

    { name:'frontImg', maxCount:1 },
    { name:'backImg', maxCount:1 },
    { name:'rightImg', maxCount:1 },
    { name:'leftImg', maxCount:1 },

    { name:'ownershipFrontImg', maxCount:1 },
    { name:'ownershipBackImg', maxCount:1 },

    { name:'insuranceImg', maxCount:1 }

]),

(req,res)=>{

    try{

        const orders = readOrders();

        const orderId =
        Date.now().toString();

        const files =
        req.files || {};

        const order = {

            id:orderId,

            phone:
            req.body.phone || '',

            service:
            req.body.service || '',

            problem:
            req.body.problem || '',

            location:
            req.body.location || '',

            latitude:
            req.body.latitude || '',

            longitude:
            req.body.longitude || '',

            status:'جديد',

            createdAt:new Date(),

            messages:[],

            files:{

                frontImg:
                files.frontImg?.[0]?.filename || '',

                backImg:
                files.backImg?.[0]?.filename || '',

                rightImg:
                files.rightImg?.[0]?.filename || '',

                leftImg:
                files.leftImg?.[0]?.filename || '',

                ownershipFrontImg:
                files.ownershipFrontImg?.[0]?.filename || '',

                ownershipBackImg:
                files.ownershipBackImg?.[0]?.filename || '',

                insuranceImg:
                files.insuranceImg?.[0]?.filename || ''

            }

        };

        orders.unshift(order);

        saveOrders(orders);

        io.emit(
            'newOrder',
            order
        );

        res.json({

            success:true,

            orderId

        });

    }catch(err){

        console.log(err);

        res.status(500).json({

            success:false,

            error:'SERVER_ERROR'

        });

    }

});


/* =========================================
   CHAT FILE UPLOAD
========================================= */

app.post(

'/api/chat-upload',

upload.single('file'),

(req,res)=>{

    try{

        if(!req.file){

            return res.json({
                success:false
            });
        }

        const fileUrl =
        '/uploads/' +
        req.file.filename;

        let type = 'file';

        if(
            req.file.mimetype.startsWith('image/')
        ){

            type = 'image';

        }

        else if(

            req.file.mimetype.startsWith('audio/')
            ||
            req.file.mimetype.includes('webm')

        ){

            type = 'audio';

        }

        res.json({

            success:true,

            url:fileUrl,

            type

        });

    }catch(err){

        console.log(err);

        res.status(500).json({
            success:false
        });

    }

});

/* =========================================
   UPDATE STATUS
========================================= */

app.post(

'/api/update-status',

(req,res)=>{

    try{

        const {
            orderId,
            status
        } = req.body;

        const orders =
        readOrders();

        const order =
        orders.find(
            o=>o.id == orderId
        );

        if(!order){

            return res.json({
                success:false
            });
        }

        order.status = status;

        saveOrders(orders);

        io.to(orderId).emit(
            'orderStatusUpdate',
            {
                orderId,
                status
            }
        );

        res.json({
            success:true
        });

    }catch(err){

        console.log(err);

        res.status(500).json({
            success:false
        });

    }

});

/* =========================================
   SERVICES API
========================================= */

/* ===== GET SERVICES ===== */

app.get('/api/services',(req,res)=>{

    res.json(
        readServices()
    );

});

/* ===== ADD SERVICE ===== */

app.post('/api/services',(req,res)=>{

    const services =
    readServices();

    const service = {

        id:Date.now(),

        jobNo:
        req.body.jobNo || '',

        date:
        req.body.date || '',

        member:
        req.body.member || '',

        mobile:
        req.body.mobile || '',

        vehicleNo:
        req.body.vehicleNo || '',

        from:
        req.body.from || '',

        to:
        req.body.to || '',

        vehicleModel:
        req.body.vehicleModel || '',

        color:
        req.body.color || '',

        price:
        req.body.price || '',

        km:
        req.body.km || ''

    };

    services.unshift(service);

    saveServices(services);

    res.json({

        success:true

    });

});

/* ===== DELETE SERVICE ===== */

app.delete(

'/api/services/:id',

(req,res)=>{

    let services =
    readServices();

    services =
    services.filter(
        s => s.id != req.params.id
    );

    saveServices(services);

    res.json({

        success:true

    });

});

app.post("/api/cars", (req, res) => {

    const carsFile = path.join(
        __dirname,
        "database",
        "cars.json"
    );


    let cars = [];


    if (fs.existsSync(carsFile)) {

        cars = JSON.parse(
            fs.readFileSync(carsFile, "utf8")
        );

    }


    const newCar = {

        id: Date.now(),

        name: req.body.name || "",

        plate: req.body.plate || "",

        driver: req.body.driver || "",

        status: "Available"

    };


    cars.push(newCar);


    fs.writeFileSync(
        carsFile,
        JSON.stringify(cars, null, 2)
    );


    io.emit("carsUpdated", cars);


    res.json({
        success: true,
        car: newCar
    });

});

/* =========================================
   CARS TRACKING
========================================= */

let cars = [

{
    "id": 1,
    "name": "Lexus",
    "plate": "12345",
    "driver": "AMER",
    "phone": "92535711",
    "status": "Available",
    "lat": 23.5926,
    "lng": 58.3918
  },
  {
    "id": 2,
    "name": "TOYOTA R4",
    "plate": "12346",
    "driver": "Ahmed",
    "phone": "97300005",
    "status": "Available",
    "lat": 23.6073,
    "lng": 58.3702
  },
  {
    "id": 3,
    "name": "HUYNDAI JS",
    "plate": "12347",
    "driver": "FAWAZ",
    "phone": "76648889",
    "status": "Available",
    "lat": 23.6027,
    "lng": 58.3999
  },
  {
    "id": 4,
    "name": "HUYNDAI H.1",
    "plate": "12348",
    "driver": "ALAA",
    "phone": "95222419",
    "status": "Available",
    "lat": 23.6402,
    "lng": 58.4008
  },
  {
    "id": 5,
    "name": "HUYNDAI H.1",
    "plate": "12349",
    "driver": "ALI",
    "phone": "76648889",
    "status": "Available",
    "lat": 23.6387,
    "lng": 58.4311
  }

];



/* =========================================
   SOCKET IO
========================================= */

io.on('connection',(socket)=>{

socket.on("driverLogin",(driver)=>{

    driversSockets[driver.carId] = socket.id;

    console.log(
        "Driver Online:",
        driver.driver
    );

});

socket.emit('carsLocations',cars);


socket.on("assignJob",(job)=>{

    const socketId =

    driversSockets[job.carId];

    if(!socketId){

        socket.emit(

            "driverOffline"

        );

        return;

    }

    io.to(socketId).emit(

        "newJob",

        job

    );

});

// ===== DRIVER GPS LOCATION =====

socket.on('driverLocation',data=>{


    const car = cars.find(
        c => c.id == data.id
    );


    if(!car){

        console.log(
            "Car not found:",
            data.id
        );

        return;

    }


    car.lat = data.lat;

    car.lng = data.lng;

let tracks = readTracks();

tracks.push({

    carId: car.id,

    lat: data.lat,

    lng: data.lng,

    speed: data.speed || 0,

    status: car.status,

    time: Date.now()

});

// الاحتفاظ بآخر 50000 نقطة فقط
if(tracks.length > 50000){

    tracks = tracks.slice(-50000);

}

saveTracks(tracks);

    car.driver = data.name;

    car.phone = data.phone;

    car.status = data.status || "Available";


    io.emit(
        'carMoved',
        car
    );


});

socket.on('updateCarLocation',data=>{

const car=cars.find(c=>c.id==data.id);

if(!car)return;

car.lat=data.lat;
car.lng=data.lng;

io.emit('carMoved',car);

});
    console.log(
        'Client Connected:',
        socket.id
    );

    /* ===== SOCKET ROLE REGISTRY ===== */
    socket.data.role = null;

    socket.on('registerRole', (role) => {
        const normalized = String(role || '').toLowerCase().trim();

        if (!['customer', 'admin'].includes(normalized)) {
            voiceLog('ROLE REJECTED', {
                socketId: socket.id,
                role
            });
            return;
        }

        socket.data.role = normalized;

        if(normalized === 'admin'){
            socket.join('voice-admins');
        }

        voiceLog('ROLE REGISTERED', {
            socketId: socket.id,
            role: normalized,
            adminRoom: normalized === 'admin' ? 'voice-admins' : null
        });
    });

    /* ===== JOIN ROOM ===== */

    socket.on(

    'joinOrderRoom',

    ({ orderId })=>{

        const room = String(orderId || '');
        if(!room) return;

        if(socket.rooms.has(room)){
            console.log('[ROOM] ALREADY JOINED:', room, 'socket:', socket.id);
            return;
        }

        socket.join(room);

        console.log('[ROOM] JOIN:', room, 'socket:', socket.id);

    });

    /* ===== SEND MESSAGE ===== */

    socket.on(

    'sendMessage',

    (data)=>{

        try{

            const {

                orderId,
                sender,
                message,
                type

            } = data;

            const msg = {

                id:
                Date.now().toString(),

                sender,

                message,

                type:
                type || 'text',

                createdAt:
                new Date()

            };

            const orders =
            readOrders();

            const order =
            orders.find(
                o=>o.id == orderId
            );

            if(order){

                if(!order.messages){

                    order.messages = [];
                }

                order.messages.push(msg);

order.unread = (order.unread || 0) + 1;

                saveOrders(orders);
            }

            io.to(orderId).emit(

                'newMessage',

                {
                    orderId,
                    ...msg
                }

            );

        }catch(err){

            console.log(err);

        }

    });



/* ===== LIVE VOICE CALL / WEBRTC SIGNALING ===== */
const voiceRoomInfo = new Map();

function voiceRoomMembers(orderId){
    const room = String(orderId || '');
    if(!room) return [];
    const members = io.sockets.adapter.rooms.get(room);
    return members ? [...members] : [];
}

function voiceLog(event, data={}){
    console.log(`[VOICE ${event}]`, JSON.stringify(data));
}

socket.on('voiceCallRequest',(data={})=>{
    const orderId = String(data.orderId || '');
    if(!orderId){
        voiceLog('REQUEST REJECTED', {
            socketId:socket.id,
            reason:'missing orderId'
        });
        return;
    }

    const caller = data.caller || socket.data.role || 'client';

    const membersBefore = voiceRoomMembers(orderId);

    voiceRoomInfo.set(orderId, {
        callerSocketId: socket.id,
        caller,
        createdAt: Date.now()
    });

    voiceLog('REQUEST', {
        socketId: socket.id,
        orderId,
        caller,
        role: socket.data.role || null,
        members: membersBefore
    });

    /*
     * CUSTOMER -> ADMIN:
     * لا نعتمد على وجود الأدمن داخل غرفة الطلب، لأن الأدمن
     * قد لا يكون قد فتح الطلب بعد. نرسل الطلب مباشرة إلى
     * جميع sockets المسجلة كـ admin.
     */
    if(caller === 'client'){
        const adminRecipients = [];

        for(const [id, target] of io.sockets.sockets){
            if(id !== socket.id && target.data?.role === 'admin'){
                target.emit('voiceCallIncoming',{
                    orderId,
                    caller:'client',
                    callerName:data.callerName || '',
                    callerPhone:data.callerPhone || '',
                    at:Date.now()
                });
                adminRecipients.push(id);
            }
        }

        // إرسال عبر غرفة الأدمن أيضاً، مع منع تكرار الإرسال لنفس socket.
        // هذا يجعل توجيه المكالمة مستقلاً عن غرفة الطلب.
        const adminRoom = io.sockets.adapter.rooms.get('voice-admins');
        const roomAdmins = adminRoom ? [...adminRoom].filter(id => id !== socket.id) : [];

        for(const adminId of roomAdmins){
            if(!adminRecipients.includes(adminId)){
                const target = io.sockets.sockets.get(adminId);
                if(target){
                    target.emit('voiceCallIncoming',{
                        orderId,
                        caller:'client',
                        callerName:data.callerName || '',
                        callerPhone:data.callerPhone || '',
                        at:Date.now()
                    });
                    adminRecipients.push(adminId);
                }
            }
        }

        voiceLog('INCOMING SENT DIRECT TO ADMINS', {
            from: socket.id,
            orderId,
            recipients: adminRecipients,
            adminRoomMembers: roomAdmins
        });

        /*
         * Fallback: إذا لم تكن أدوار الأدمن مسجلة، حاول إرسالها
         * إلى sockets الموجودة داخل الغرفة كما كان النظام سابقاً.
         */
        if(adminRecipients.length === 0){
            const fallbackRecipients = membersBefore.filter(id => id !== socket.id);

            socket.to(orderId).emit('voiceCallIncoming',{
                orderId,
                caller:'client',
                callerName:data.callerName || '',
                callerPhone:data.callerPhone || '',
                at:Date.now()
            });

            voiceLog('INCOMING SENT ROOM FALLBACK', {
                from: socket.id,
                orderId,
                recipients: fallbackRecipients
            });
        }

        return;
    }

    /*
     * ADMIN -> CUSTOMER:
     * العميل عادةً يكون داخل غرفة الطلب، لذلك نستخدم الغرفة.
     */
    socket.to(orderId).emit('voiceCallIncoming',{
        orderId,
        caller:'admin',
        callerName:data.callerName || '',
        callerPhone:data.callerPhone || '',
        at:Date.now()
    });

    voiceLog('INCOMING SENT TO ROOM', {
        from: socket.id,
        orderId,
        recipients: membersBefore.filter(id => id !== socket.id)
    });
});
socket.on('voiceCallAccepted',(data={})=>{
    const orderId = String(data.orderId || '');
    if(!orderId) return;

    voiceLog('ACCEPTED', {
        socketId:socket.id,
        orderId,
        members:voiceRoomMembers(orderId)
    });

    socket.to(orderId).emit('voiceCallAccepted',{
        orderId,
        at:Date.now()
    });
});

socket.on('voiceCallRejected',(data={})=>{
    const orderId = String(data.orderId || '');
    if(!orderId) return;

    voiceLog('REJECTED', {
        socketId:socket.id,
        orderId,
        reason:data.reason || 'rejected'
    });

    socket.to(orderId).emit('voiceCallRejected',{
        orderId,
        reason:data.reason || 'rejected',
        at:Date.now()
    });
});

socket.on('voiceCallEnded',(data={})=>{
    const orderId = String(data.orderId || '');
    if(!orderId) return;

    voiceLog('ENDED', {socketId:socket.id, orderId});
    socket.to(orderId).emit('voiceCallEnded',{orderId,at:Date.now()});
    voiceRoomInfo.delete(orderId);
});

socket.on('voiceWebRTCOffer',(data={})=>{
    const orderId = String(data.orderId || '');
    if(!orderId || !data.offer) return;

    voiceLog('OFFER', {
        socketId:socket.id,
        orderId,
        members:voiceRoomMembers(orderId)
    });

    socket.to(orderId).emit('voiceWebRTCOffer',{
        orderId,
        offer:data.offer
    });
});

socket.on('voiceWebRTCAnswer',(data={})=>{
    const orderId = String(data.orderId || '');
    if(!orderId || !data.answer) return;

    voiceLog('ANSWER', {
        socketId:socket.id,
        orderId,
        members:voiceRoomMembers(orderId)
    });

    socket.to(orderId).emit('voiceWebRTCAnswer',{
        orderId,
        answer:data.answer
    });
});

socket.on('voiceWebRTCIce',(data={})=>{
    const orderId = String(data.orderId || '');
    if(!orderId || !data.candidate) return;

    voiceLog('ICE', {
        socketId:socket.id,
        orderId
    });

    socket.to(orderId).emit('voiceWebRTCIce',{
        orderId,
        candidate:data.candidate
    });
});

    /* ===== TYPING ===== */

    socket.on(

    'typing',

    (data)=>{

        socket
        .to(data.orderId)
        .emit('typing',data);

    });

    /* ===== QUICK ORDER ===== */

    socket.on(

    'createQuickOrder',

    (data)=>{

        try{

            const orders =
            readOrders();

            const order = {

                id:
                Date.now().toString(),

                phone:
                data.phone || '',

                service:
                data.service || '',

                problem:
                data.problem || '',

                location:
                data.location || '',

                latitude:
                data.latitude || '',

                longitude:
                data.longitude || '',

                status:'جديد',

                createdAt:new Date(),

                messages:[]

            };

            orders.unshift(order);

            saveOrders(orders);

            socket.emit(

                'quickOrderCreated',

                {
                    success:true,
                    order
                }

            );

            io.emit(
                'newOrder',
                order
            );

        }catch(err){

            console.log(err);

        }

    });

// ===============================
// قبول المهمة
// ===============================

socket.on("acceptJob",(data)=>{

    io.emit("jobAccepted",data);

});

// ===============================
// رفض المهمة
// ===============================

socket.on("rejectJob",(data)=>{

    io.emit("jobRejected",data);

});

    /* ===== DISCONNECT ===== */

    socket.on('disconnect',()=>{
    voiceLog('SOCKET DISCONNECTED', {
        socketId: socket.id,
        role: socket.data?.role || null
    });

    // إزالة أي مكالمات مرتبطة بهذا الـSocket.
    for(const [orderId, info] of voiceRoomInfo.entries()){
        if(info?.callerSocketId === socket.id){
            voiceRoomInfo.delete(orderId);
        }
    }

for(const id in driversSockets){

    if(driversSockets[id] === socket.id){

        delete driversSockets[id];

        break;

    }

}
        console.log(
            'Client Disconnected:',
            socket.id
        );

    });

});

// ===============================
// GET CARS
// ===============================

app.get('/api/cars',(req,res)=>{

    try{

        const cars =
        JSON.parse(
            fs.readFileSync(
                path.join(
                    __dirname,
                    'database',
                    'cars.json'
                )
            )
        );


        res.json(cars);


    }catch(err){

        console.log(err);

        res.status(500).json({

            success:false,

            error:"Cannot load cars"

        });

    }

});

function readTracks(){

    const file = path.join(
        __dirname,
        "database",
        "tracks.json"
    );

    if(!fs.existsSync(file)){

        fs.mkdirSync(
            path.dirname(file),
            { recursive:true }
        );

        fs.writeFileSync(
            file,
            "[]"
        );

    }

    return JSON.parse(
        fs.readFileSync(file,"utf8")
    );

}

function saveTracks(tracks){

    const file = path.join(
        __dirname,
        "database",
        "tracks.json"
    );

    fs.mkdirSync(
        path.dirname(file),
        { recursive:true }
    );

    fs.writeFileSync(
        file,
        JSON.stringify(
            tracks,
            null,
            2
        )
    );

}

function readTracks() {

    try {

        const file = path.join(
            __dirname,
            "database",
            "tracks.json"
        );

        if (!fs.existsSync(file)) {

            fs.writeFileSync(
                file,
                "[]"
            );

            return [];
        }

        const data = fs.readFileSync(
            file,
            "utf8"
        );

        if (!data.trim()) {
            return [];
        }

        return JSON.parse(data);

    } catch (err) {

        console.error(
            "TRACKS ERROR:",
            err
        );

        return [];
    }

}

function saveTracks(tracks){

    fs.writeFileSync(

        path.join(
            __dirname,
            "database",
            "tracks.json"
        ),

        JSON.stringify(
            tracks,
            null,
            2
        )

    );

}

app.get("/api/tracks",(req,res)=>{

    try {

        const carId = Number(req.query.carId);
        const hours = Number(req.query.hours || 24);

        const from =
            Date.now() -
            (hours * 60 * 60 * 1000);

        const tracks =
            readTracks().filter(t=>
                t.carId === carId &&
                t.time >= from
            );

        res.json({
            success:true,
            tracks
        });

    } catch(err){

        console.error(err);

        res.status(500).json({
            success:false,
            error:err.message
        });

    }

});

/* =========================================
   404
========================================= */

app.use((req,res)=>{

    res.status(404).json({

        success:false,

        error:'404 NOT FOUND'

    });

});

/* =========================================
   START SERVER
========================================= */

setInterval(()=>{

    cars.forEach(car=>{

        car.lat +=
        (Math.random()-0.5)*0.001;

        car.lng +=
        (Math.random()-0.5)*0.001;

    });

    io.emit(
        'carsLocations',
        cars
    );

},3000);

app.get('/api/cars',(req,res)=>{


    const file =
    path.join(
        __dirname,
        'database',
        'cars.json'
    );


    fs.readFile(
        file,
        'utf8',
        (err,data)=>{


            if(err){

                return res.json({
                    success:false,
                    error:"cars file not found"
                });

            }


            res.json({

                success:true,

                cars:JSON.parse(data)

            });


        }
    );


});

app.get('/api/drivers-location',(req,res)=>{

    res.json({
        drivers:[]
    });

});

server.listen(PORT,()=>{

    console.log(`

=========================================
SERVER RUNNING
PORT: ${PORT}
=========================================

`);

});