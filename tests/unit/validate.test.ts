import { jest } from "@jest/globals";
import type { NextFunction, Request, Response } from "express";
import { z } from "zod";
import { validate } from "../../src/middlewares/validate.js";
import { AppError } from "../../src/utils/app-error.js";

const schema = z.object({
  name: z.string().min(1),
  price: z.number().positive(),
});

describe("middleware validate", () => {
  it("meneruskan request jika body valid", () => {
    const req = { body: { name: "Kaos", price: 50000 } } as unknown as Request;
    const res = { locals: {} } as unknown as Response;
    const next = jest.fn();

    validate({ body: schema })(req, res, next as unknown as NextFunction);

    expect(next).toHaveBeenCalledWith();
    expect(res.locals.validated).toEqual({ body: { name: "Kaos", price: 50000 } });
  });

  it("mengirim AppError jika body tidak valid", () => {
    const req = { body: { name: "Kaos", price: -1 } } as unknown as Request;
    const res = { locals: {} } as unknown as Response;
    const next = jest.fn();

    validate({ body: schema })(req, res, next as unknown as NextFunction);

    expect(next).toHaveBeenCalledWith(expect.any(AppError));
    expect(res.locals.validated).toBeUndefined();
  });
});
