"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.BookService = void 0;
const prisma_1 = require("../../config/prisma");
const createBook = async (payload) => {
    const { _id, reviews, ...data } = payload;
    const book = await prisma_1.prisma.book.create({ data });
    return book;
};
const getAllBooks = async () => {
    const books = await prisma_1.prisma.book.findMany();
    return books;
};
const getSingleBook = async (id) => {
    const book = await prisma_1.prisma.book.findUnique({ where: { id } });
    return book;
};
exports.BookService = {
    createBook,
    getAllBooks,
    getSingleBook,
};
//# sourceMappingURL=book.service.js.map