import { Module } from "@nestjs/common";
import { MulterModule } from "@nestjs/platform-express";

import { PersistenceModule } from "../persistence/persistence.module";

import { RecordController } from "./record.controller";

@Module({
  imports: [
    PersistenceModule,
    MulterModule.register({
      limits: { fileSize: 50 * 1024 * 1024 } // 50MB max
    })
  ],
  controllers: [RecordController]
})
export class RecordModule {}

