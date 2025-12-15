import prisma from "../../../shared/prisma";
import { IBanner } from "./content.interface";

const createContent = async (images: IBanner) => {
  const banner = await prisma.banner.create({
    data: {
      images: images.images,
    },
  });

  return banner;
};

export const ContentService = {
  createContent,
};
