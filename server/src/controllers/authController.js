import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import prisma from '../utils/prisma.js';
import { AppError } from '../middlewares/errorHandler.js';

const JWT_SECRET = process.env.JWT_SECRET || 'bookit_super_secret_key';
const JWT_EXPIRES_IN = '24h';

// Helper to sign JWT
const signToken = (id) => {
  return jwt.sign({ id }, JWT_SECRET, {
    expiresIn: JWT_EXPIRES_IN,
  });
};

// @desc    Register a new user (User or Organizer)
// @route   POST /api/auth/signup
export const signup = async (req, res, next) => {
  try {
    const { email, password, role } = req.body;

    if (!email || !password) {
      return next(new AppError('Please provide email and password.', 400));
    }

    // Check if email already registered
    const existingUser = await prisma.user.findUnique({
      where: { email },
    });

    if (existingUser) {
      return next(new AppError('Email address already registered.', 409));
    }

    // Validate role if provided
    let userRole = 'USER';
    if (role) {
      const upperRole = role.toUpperCase();
      if (upperRole === 'ORGANIZER' || upperRole === 'USER') {
        userRole = upperRole;
      } else {
        return next(new AppError('Invalid user role specified. Must be USER or ORGANIZER.', 400));
      }
    }

    // Hash Password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Create User
    const user = await prisma.user.create({
      data: {
        email,
        password: hashedPassword,
        role: userRole,
      },
      select: {
        id: true,
        email: true,
        role: true,
        createdAt: true,
      },
    });

    // Generate Token
    const token = signToken(user.id);

    res.status(201).json({
      status: 'success',
      token,
      data: {
        user,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Verify credentials and return JWT
// @route   POST /api/auth/login
export const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return next(new AppError('Please provide email and password.', 400));
    }

    // Fetch user with password hash
    const user = await prisma.user.findUnique({
      where: { email },
    });

    if (!user || !(await bcrypt.compare(password, user.password))) {
      return next(new AppError('Incorrect email or password.', 401));
    }

    // Generate token
    const token = signToken(user.id);

    res.status(200).json({
      status: 'success',
      token,
      data: {
        user: {
          id: user.id,
          email: user.email,
          role: user.role,
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Logout user (stateless JWT, instruction to clear on client)
// @route   POST /api/auth/logout
export const logout = async (req, res, next) => {
  res.status(200).json({
    status: 'success',
    message: 'User logged out successfully. Please delete token on the client side.',
  });
};
