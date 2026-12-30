const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");

const UserSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, "Por favor, adicione um nome"],
    trim: true,
    maxlength: [50, "Nome não pode ter mais de 50 caracteres"],
  },
  email: {
    type: String,
    required: [true, "Por favor, adicione um email"],
    unique: true,
    match: [
      /^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/,
      "Por favor, adicione um email válido",
    ],
  },
  password: {
    type: String,
    required: [true, "Por favor, adicione uma senha"],
    minlength: [8, "Senha deve ter no mínimo 8 caracteres"],
    select: false,
  },
  role: {
    type: String,
    enum: ["user", "admin"],
    default: "user",
  },
  profileImage: {
    public_id: {
      type: String,
      default: 'default_profile_image'
    },
    url: {
      type: String,
      default: 'https://res.cloudinary.com/dgawnelu9/image/upload/v1695321871/default-profile_hj3bik.png'
    }
  },
  favorites: {
    movies: [
      {
        id: String,
        title: String,
        poster_path: String,
        addedAt: {
          type: Date,
          default: Date.now,
        },
      },
    ],
    tvShows: [
      {
        id: String,
        name: String,
        poster_path: String,
        addedAt: {
          type: Date,
          default: Date.now,
        },
      },
    ],
  },
  watchlist: {
    movies: [
      {
        id: String,
        title: String,
        poster_path: String,
        addedAt: {
          type: Date,
          default: Date.now,
        },
      },
    ],
    tvShows: [
      {
        id: String,
        name: String,
        poster_path: String,
        addedAt: {
          type: Date,
          default: Date.now,
        },
      },
    ],
  },
  watched: {
    movies: [
      {
        id: String,
        title: String,
        poster_path: String,
        addedAt: {
          type: Date,
          default: Date.now,
        },
      },
    ],
    tvShows: [
      {
        id: String,
        name: String,
        poster_path: String,
        addedAt: {
          type: Date,
          default: Date.now,
        },
      },
    ],
  },
  resetPasswordToken: String,
  resetPasswordExpire: Date,
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

UserSchema.pre("save", async function (next) {
  if (!this.isModified("password")) {
    return next();
  }

  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
});

UserSchema.methods.getSignedJwtToken = function () {
  return jwt.sign({ id: this._id }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRE,
  });
};

UserSchema.methods.matchPassword = async function (enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

// Gerar e hash token de reset de senha
UserSchema.methods.getResetPasswordToken = function () {
  // Gerar token
  const resetToken = crypto.randomBytes(20).toString("hex");

  // Hash token e definir no resetPasswordToken
  this.resetPasswordToken = crypto
    .createHash("sha256")
    .update(resetToken)
    .digest("hex");

  // Definir expiração (10 minutos)
  this.resetPasswordExpire = Date.now() + 10 * 60 * 1000;

  return resetToken;
};

module.exports = mongoose.model("User", UserSchema);
