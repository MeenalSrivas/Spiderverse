import mongoose from "mongoose";


const ConnectDb = async () => {
    await mongoose.connect(process.env.Mongo_URl)
    console.log('connect to mongodb')

}
export default ConnectDb;


