import { UserData } from "../../type";
import { pool } from "../../DB";
import bcrypt from "bcryptjs";
import AppError from "../../utils/appError";
import { generateToken } from "../../utils/generateToken";

const signupUser = async(payload: UserData)=> {

    const { name, email, password, role} = payload;
  
    //  checking email exist or not
    const emailExist = await pool.query(`
            SELECT email FROM users WHERE
            email=$1
        `, [email]);

        if(emailExist.rows.length > 0){
            throw new AppError("email already registered", 409)
        }

        
        const pass = password.toString()
        const hashedPassword = await bcrypt.hash(pass, 12);

        const result = await pool.query(`
                INSERT INTO users (name, email, password, role)
                VALUES ($1, $2, $3, COALESCE($4, 'attendee')) RETURNING *
            `,[name, email, hashedPassword, role]);

            delete result.rows[0].password;
        
        return result;
}



const logInUser = async(payload: UserData)=> {
    const {email , password} = payload;

    // making sure password goes as string !
    const pass = password.toString();

    const validUser = await pool.query(`
            SELECT * FROM users
            WHERE email=$1
        `, [email])

    if(validUser.rowCount === 0){
        throw new AppError("invalid email or password,", 401)
    }

    const hashedPass = validUser.rows[0].password

    const validPass = await bcrypt.compare(pass, hashedPass);

    if(!validPass){
        throw new AppError("invalid email or password", 401)
    }

    const user = validUser.rows[0];

    const jwtPayload = {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role
    }

   const token =  generateToken(jwtPayload);

//    deleting the password before sending the logged in user info as response
//    delete user.password;

    return {token, user: jwtPayload}
}

export const authService = {
    signupUser,
    logInUser,
}