const mongoose = require("mongoose");

const connect = async () => {
    const uri = process.env.MONGODB_URI || "mongodb+srv://db_user:O8UoHlatJuAfq2EQ@cluster0.lmbabjf.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0/acko";
    return mongoose.connect(uri, {
        serverSelectionTimeoutMS: 5000,
    });
}

module.exports = connect
