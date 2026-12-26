-- Indexes on the feed foreign keys that had none (database.md rule 11; review M-1 of #149).

-- CreateIndex
CREATE INDEX "feed_buy_request_responses_seller_id_idx" ON "feed_buy_request_responses"("seller_id");

-- CreateIndex
CREATE INDEX "feed_buy_requests_type_id_idx" ON "feed_buy_requests"("type_id");

-- CreateIndex
CREATE INDEX "feed_buy_requests_removed_by_idx" ON "feed_buy_requests"("removed_by");

-- CreateIndex
CREATE INDEX "feed_listings_removed_by_idx" ON "feed_listings"("removed_by");

-- CreateIndex
CREATE INDEX "feed_seller_application_types_type_id_idx" ON "feed_seller_application_types"("type_id");

-- CreateIndex
CREATE INDEX "feed_seller_applications_decided_by_idx" ON "feed_seller_applications"("decided_by");

-- CreateIndex
CREATE INDEX "feed_seller_applications_document_media_id_idx" ON "feed_seller_applications"("document_media_id");

