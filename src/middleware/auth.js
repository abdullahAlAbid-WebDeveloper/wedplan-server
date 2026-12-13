import { ObjectId } from "mongodb";
import { createRemoteJWKSet, jwtVerify } from "jose";
import { usersCollection } from "../config/db.js";

// Better Auth publishes its public keys here, so we can check its JWT tokens.
const JWKS = createRemoteJWKSet(
  new URL(`${process.env.CLIENT_URL}/api/auth/jwks`),
);

// "Bearer abc.def.ghi" -> "abc.def.ghi"
function readToken(authorization) {
  if (!authorization || !authorization.startsWith("Bearer ")) {
    return "";
  }

  return authorization.slice(7);
}

// Step 1: check the JWT and load the user on the request.
export async function isAuthenticated(req, res, next) {
  const token = readToken(req.headers.authorization);

  if (!token) {
    return res.status(401).send({ message: "Please sign in first." });
  }

  let payload;

  try {
    const result = await jwtVerify(token, JWKS, {
      issuer: process.env.CLIENT_URL,
      audience: process.env.CLIENT_URL,
    });

    payload = result.payload;
  } catch {
    return res
      .status(401)
      .send({ message: "Your session is invalid or has expired." });
  }

  if (!ObjectId.isValid(payload.sub)) {
    return res.status(401).send({ message: "Invalid session." });
  }

  // Load the real user so a blocked account is stopped right away.
  const user = await usersCollection.findOne({
    _id: new ObjectId(payload.sub),
  });

  if (!user) {
    return res.status(401).send({ message: "User not found." });
  }

  if (user.isBlocked) {
    return res
      .status(403)
      .send({ message: "Your account is blocked. Please contact support." });
  }

  req.user = {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    image: user.image,
    role: user.role || "customer",
  };

  next();
}

// Step 2: allow only some roles, for example allowRoles(["admin"]).
export function allowRoles(roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res
        .status(403)
        .send({ message: "You are not allowed to do this." });
    }

    next();
  };
}
