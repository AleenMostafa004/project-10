
require("dotenv").config();

const cloudinary = require("./config/cloudinary");

async function testCloudinary() {
    try {
        const result = await cloudinary.uploader.upload(
            "https://res.cloudinary.com/demo/image/upload/sample.jpg",
            {
                folder: "DropLive-Test"
            }
        );

        console.log("UPLOAD SUCCESS!");
        console.log("IMAGE URL:", result.secure_url);

    } catch (error) {
        console.log("TEST FAILED:");
        console.dir(error, { depth: null });
    }
}

testCloudinary();
