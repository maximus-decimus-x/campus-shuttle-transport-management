
import { AppError } from "../../utils";
import { isManager } from "../../middleware/auth";
import { resources } from "./resource.config";
import { resourceRepository } from "./resource.repository";

function getConfig(resource: string) {
  const config = resources[resource];

  if (!config) {
    throw new AppError(404, "Resource not found");
  }

  return config;
}

export const resourceService = {
  async list(
    resource: string,
    query: any,
    auth: { userId: number; role: string }
  ) {
    const config = getConfig(resource);

    return resourceRepository.list(config, {
      ...query,
      userId: auth.userId,
      isManager: isManager(auth.role)
    });
  },

  async get(
    resource: string,
    id: number,
    auth: { userId: number; role: string }
  ) {
    const row = await resourceRepository.find(
      getConfig(resource),
      id,
      auth.userId,
      isManager(auth.role)
    );

    if (!row) {
      throw new AppError(404, "Record not found");
    }

    return row;
  },

  async create(
    resource: string,
    body: Record<string, unknown>,
    auth: { userId: number; role: string }
  ) {
    const config = getConfig(resource);

    if (
      config.managerWrite &&
      !isManager(auth.role) &&
      !config.owner
    ) {
      throw new AppError(
        403,
        "Only administrators or dispatchers can create this resource"
      );
    }

    // Use the special transaction for bookings.
    if (resource === "bookings") {
      return resourceRepository.createBooking(
        body as {
          seatsbooked: number;
          tripsid: number;
          passengerid: number;
          status: string;
          traveldate?: string;
        },
        auth.userId
      );
    }

    if (config.owner && !isManager(auth.role)) {
      delete body[config.owner];
    }

    return resourceRepository.create(
      config,
      body,
      auth.userId
    );
  },

  async update(
    resource: string,
    id: number,
    body: Record<string, unknown>,
    auth: { userId: number; role: string }
  ) {
    const config = getConfig(resource);

    if (Object.keys(body).length === 0) {
  throw new AppError(400, "Update body cannot be empty");
  }
  
    if (
      config.managerWrite &&
      !isManager(auth.role) &&
      !config.owner
    ) {
      throw new AppError(
        403,
        "Only administrators or dispatchers can update this resource"
      );
    }

    const row = await resourceRepository.update(
      config,
      id,
      body,
      auth.userId,
      isManager(auth.role)
    );

    if (!row) {
      throw new AppError(
        404,
        "Record not found or not owned by current user"
      );
    }

    return row;
  },

  async remove(
    resource: string,
    id: number,
    auth: { userId: number; role: string }
  ) {
    const config = getConfig(resource);

    if (
      config.managerWrite &&
      !isManager(auth.role) &&
      !config.owner
    ) {
      throw new AppError(
        403,
        "Only administrators or dispatchers can delete this resource"
      );
    }

    const removed = await resourceRepository.remove(
      config,
      id,
      auth.userId,
      isManager(auth.role)
    );

    if (!removed) {
      throw new AppError(
        404,
        "Record not found or not owned by current user"
      );
    }
  }
};
