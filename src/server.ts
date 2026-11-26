import app from "./app";
import config from "./config";
import initDb from "./DB";


const port = config.port;

const main = async () => {
  try {

    // initializing DB
    await initDb();

    app.listen(port, () => {
      console.log(`Example app listening on port ${port}`);
    });
  } catch (error: any) {
    throw new Error("Internal Server Error!", error.message);
  }
};

main();
