-- Make the customer-provided address label optional without changing existing labels.
ALTER TABLE "Address"
    ALTER COLUMN "title" DROP NOT NULL;

-- Store map coordinates independently from any map provider.
ALTER TABLE "Address"
    ADD COLUMN "latitude" DOUBLE PRECISION,
    ADD COLUMN "longitude" DOUBLE PRECISION;

-- Keep coordinate pairs valid even for writes that bypass the HTTP schemas.
ALTER TABLE "Address"
    ADD CONSTRAINT "Address_coordinates_are_paired"
        CHECK (("latitude" IS NULL) = ("longitude" IS NULL)),
    ADD CONSTRAINT "Address_latitude_range"
        CHECK ("latitude" IS NULL OR ("latitude" >= -90 AND "latitude" <= 90)),
    ADD CONSTRAINT "Address_longitude_range"
        CHECK ("longitude" IS NULL OR ("longitude" >= -180 AND "longitude" <= 180));
