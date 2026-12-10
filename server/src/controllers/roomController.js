import crypto from "node:crypto";
import * as roomModel from "../models/roomModel.js";
import { AppError } from "../utils/appError.js";
import { parsePositiveId } from "../utils/params.js";

function generateJoinCode() {
  return crypto.randomBytes(4).toString("hex").toUpperCase();
}

export async function listRooms(req, res) {
  const rooms = await roomModel.findRoomsForUser(req.user.id);
  res.json({ rooms });
}

export async function createRoom(req, res) {
  const room = await roomModel.createRoom({
    ownerId: req.user.id,
    name: req.body.name,
    joinCode: generateJoinCode(),
  });
  res.status(201).json({ room });
}

export async function joinRoom(req, res) {
  const room = await roomModel.joinRoomByCode(req.body.joinCode, req.user.id);
  if (!room) {
    throw new AppError(404, "ROOM_NOT_FOUND", "Invalid study room join code");
  }
  res.json({ room });
}

export async function getRoom(req, res) {
  const roomId = parsePositiveId(req.params.id, "room ID");
  const room = await roomModel.findRoomByIdForMember(roomId, req.user.id);
  if (!room) {
    throw new AppError(404, "NOT_FOUND", "Study room not found");
  }
  res.json({ room });
}
