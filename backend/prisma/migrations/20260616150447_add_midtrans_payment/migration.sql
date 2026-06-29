-- AlterTable
ALTER TABLE `payments` ADD COLUMN `snapToken` VARCHAR(191) NULL,
    ADD COLUMN `transactionId` VARCHAR(191) NULL,
    MODIFY `method` ENUM('TUNAI', 'TRANSFER', 'QRIS', 'MIDTRANS') NOT NULL;
