import { prisma } from "../../config/prisma";
import { IBook } from "./book.interface";

const createBook = async (payload: IBook) => {
  const { _id, reviews, ...data } = payload;
  const book = await prisma.book.create({ data });
  return book;
};

const getAllBooks = async (): Promise<IBook[]> => {
  const books = await prisma.book.findMany();
  return books as unknown as IBook[];
};

const getSingleBook = async (id: string) => {
  const book = await prisma.book.findUnique({ where: { id } });
  return book;
};

export const BookService = {
  createBook,
  getAllBooks,
  getSingleBook,
};
