package com.app.bloompath.controller;

import com.app.bloompath.model.StoreProfile;
import com.app.bloompath.model.PricingItem;
import com.app.bloompath.repository.PricingItemRepository;
import com.app.bloompath.repository.StoreProfileRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.Map;
import java.util.List;

@RestController
@RequestMapping("/api/store")
@CrossOrigin(origins = "*")
public class StoreController {

    private final StoreProfileRepository storeRepository;
    private final PricingItemRepository pricingRepository;

    public StoreController(StoreProfileRepository storeRepository, PricingItemRepository pricingRepository) {
        this.storeRepository = storeRepository;
        this.pricingRepository = pricingRepository;
    }

    @GetMapping("/public")
    public ResponseEntity<?> getPublishedStores() {
        return ResponseEntity.ok(storeRepository.findByPublishedTrue());
    }

    @GetMapping("/{ownerEmail}/products")
    public ResponseEntity<?> getStoreProducts(@PathVariable String ownerEmail) {
        String normalized = ownerEmail.trim().toLowerCase();
        List<PricingItem> inStoreItems = pricingRepository.findByOwnerEmailOrderByIdDesc(normalized)
                .stream()
                .filter(PricingItem::isInStore)
                .toList();
        return ResponseEntity.ok(inStoreItems);
    }

    @GetMapping("/{ownerEmail}")
    public ResponseEntity<?> getStore(@PathVariable String ownerEmail) {
        String normalized = ownerEmail.trim().toLowerCase();
        return storeRepository.findByOwnerEmail(normalized)
                .<ResponseEntity<?>>map(ResponseEntity::ok)
                .orElseGet(() -> ResponseEntity.notFound().build());
    }

    @PostMapping
    public ResponseEntity<?> saveOrUpdateStore(@RequestBody StoreProfile req) {
        if (req.getOwnerEmail() == null || req.getOwnerEmail().isBlank()) {
            return ResponseEntity.badRequest().body(Map.of("message", "Owner email is required."));
        }
        if (req.getStoreName() == null || req.getStoreName().trim().length() < 2) {
            return ResponseEntity.badRequest().body(Map.of("message", "Store name must be at least 2 characters."));
        }

        String normalizedEmail = req.getOwnerEmail().trim().toLowerCase();
        StoreProfile store = storeRepository.findByOwnerEmail(normalizedEmail)
                .orElseGet(StoreProfile::new);

        store.setOwnerEmail(normalizedEmail);
        store.setStoreName(req.getStoreName().trim());
        store.setTagline(req.getTagline() != null ? req.getTagline().trim() : "");
        store.setDescription(req.getDescription() != null ? req.getDescription().trim() : "");
        store.setCategory(req.getCategory() != null ? req.getCategory().trim() : "General");
        store.setPhone(req.getPhone() != null ? req.getPhone().trim() : "");
        store.setCity(req.getCity() != null ? req.getCity().trim() : "");
        store.setBannerUrl(req.getBannerUrl() != null ? req.getBannerUrl().trim() : "");
        store.setPublished(req.isPublished());
        store.setUpdatedAt(LocalDateTime.now());

        double fee = (req.getDeliveryFee() != null && req.getDeliveryFee() > 0)
                ? req.getDeliveryFee()
                : 0.0;
        store.setDeliveryFee(fee);

        return ResponseEntity.ok(storeRepository.save(store));
    }
}