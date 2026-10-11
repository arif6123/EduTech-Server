/* eslint-disable @typescript-eslint/no-explicit-any */
import { prisma } from "../../config/prisma";
import {
  BookFilterQuery,
  IBook,
  IBookPaginationResult,
} from "./book.interface";

const createBook = async (payload: IBook) => {
  const { _id, reviews, ...data } = payload;
  const book = await prisma.book.create({ data: data as any });
  return book;
};

const getAllBooks = async (
  query: BookFilterQuery
): Promise<IBookPaginationResult> => {
  const filter: any = {};

  // 1. Search Term (Title, Author, or Details)
  if (query.searchTerm) {
    filter.OR = [
      { title: { contains: query.searchTerm, mode: "insensitive" } },
      { author: { contains: query.searchTerm, mode: "insensitive" } },
      { details: { contains: query.searchTerm, mode: "insensitive" } },
    ];
  }

  // 2. Category Filter (single or comma-separated: "Academic,Technology,Business")
  if (query.category) {
    const categories = query.category.includes(",")
      ? query.category.split(",").map((c) => c.trim())
      : [query.category];

    filter.category = categories.length === 1 ? categories[0] : { in: categories };
  }

  // 3. Copy Type Filter (Hardcopy / Softcopy)
  if (query.copyType) {
    const copyTypes = query.copyType.includes(",")
      ? query.copyType.split(",").map((ct) => ct.trim())
      : [query.copyType];

    filter.copyType = copyTypes.length === 1 ? copyTypes[0] : { in: copyTypes };
  }

  // 4. Language Filter (English / Bangla)
  if (query.language) {
    const languages = query.language.includes(",")
      ? query.language.split(",").map((l) => l.trim())
      : [query.language];

    filter.language = languages.length === 1 ? languages[0] : { in: languages };
  }

  // 5. Author Filter
  if (query.author) {
    filter.author = { contains: query.author, mode: "insensitive" };
  }

  // 6. Price Range Filter (matches on softPrice)
  if (query.minPrice || query.maxPrice) {
    filter.softPrice = {};
    if (query.minPrice) {
      filter.softPrice.gte = Number(query.minPrice);
    }
    if (query.maxPrice) {
      filter.softPrice.lte = Number(query.maxPrice);
    }
  }

  // 7. Rating Filter
  if (query.minRating) {
    filter.rating = { gte: Number(query.minRating) };
  }

  // 8. Sorting (Default: Newest books first)
  const orderBy: any = {};
  if (query.sortBy) {
    orderBy[query.sortBy] = query.sortOrder === "asc" ? "asc" : "desc";
  } else {
    orderBy.createdAt = "desc";
  }

  // 9. Pagination (Default 12 per page, Max limit capped at 100)
  const page = Math.max(Number(query.page) || 1, 1);
  const limit = Math.min(Math.max(Number(query.limit) || 12, 1), 100);
  const skip = (page - 1) * limit;

  const findOptions: any = {
    where: filter,
    orderBy,
    skip,
    take: limit,
  };

  const [books, total] = await Promise.all([
    prisma.book.findMany(findOptions),
    prisma.book.count({ where: filter }),
  ]);

  return {
    meta: {
      page,
      limit,
      total,
      totalPage: Math.ceil(total / limit),
    },
    data: books as unknown as IBook[],
  };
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
