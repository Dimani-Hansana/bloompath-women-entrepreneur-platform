package com.app.bloompath.repository;

import com.app.bloompath.model.PricingItem;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface PricingItemRepository extends JpaRepository<PricingItem, Long> {
    List<PricingItem> findByOwnerEmailOrderByIdDesc(String ownerEmail);
    List<PricingItem> findByOwnerEmailOrderByCreatedAtDesc(String ownerEmail);
}