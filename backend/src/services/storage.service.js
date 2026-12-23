const ImageKit = require("imagekit");

const imageKit = new ImageKit({
    publicKey: process.env.IMAGEKIT_PUBLIC_KEY,
    privateKey: process.env.IMAGEKIT_PRIVATE_KEY,
    urlEndpoint: process.env.IMAGEKIT_URL_ENDPOINT
});

async function uploadFile(file, fileName) {
    try {
        console.log("ImageKit: Upload started");
        console.log("Image size:", file.length);

        console.time(`ImageKit upload ${fileName}`);

        let timer;
        const timeout = new Promise((_, reject) => {
            timer = setTimeout(
                () => reject(new Error("Image upload timed out. Please try again.")),
                30000
            );
        });

        const result = await Promise.race([
            imageKit.upload({ file: file, fileName: fileName }),
            timeout
        ]).finally(() => {
            clearTimeout(timer);
            console.timeEnd(`ImageKit upload ${fileName}`);
        });

        console.log("ImageKit: Upload completed");
        console.log("Image URL:", result.url);

        return result;

    } catch (error) {
        console.log("ImageKit upload error:", error);
        throw error;
    }
}

module.exports = {
    uploadFile
};