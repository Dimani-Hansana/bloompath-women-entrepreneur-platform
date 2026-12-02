package com.app.bloompath.controller;

import com.app.bloompath.model.PricingItem;
import com.app.bloompath.repository.PricingItemRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/pricing")
@CrossOrigin(origins = "*")
public class PricingController {

    private final PricingItemRepository pricingRepository;

    public PricingController(PricingItemRepository pricingRepository) {
        this.pricingRepository = pricingRepository;
    }

    @GetMapping("/{ownerEmail}")
    public List<PricingItem> getPricingItems(@PathVariable String ownerEmail) {
        return pricingRepository.findByOwnerEmailOrderByIdDesc(ownerEmail.trim().toLowerCase());
    }

    @PostMapping
    public ResponseEntity<?> savePricingItem(@RequestBody PricingItem item) {
        if (item.getOwnerEmail() == null || item.getOwnerEmail().isBlank()) {
            return ResponseEntity.badRequest().body(Map.of("message", "Owner email is required."));
        }
        if (item.getProductName() == null || item.getProductName().trim().length() < 2) {
            return ResponseEntity.badRequest().body(Map.of("message", "Product name must be at least 2 characters."));
        }

        double mat = item.getMaterialCost() != null ? item.getMaterialCost() : 0.0;
        double pack = item.getPackagingCost() != null ? item.getPackagingCost() : 0.0;
        double lab = item.getLaborCost() != null ? item.getLaborCost() : 0.0;
        double ovh = item.getOverheadCost() != null ? item.getOverheadCost() : 0.0;

        if (mat < 0 || pack < 0 || lab < 0 || ovh < 0) {
            return ResponseEntity.badRequest().body(Map.of("message", "Cost values cannot be negative."));
        }

        double rawCostSum = mat + pack + lab + ovh;
        double margin = item.getProfitMargin() != null ? item.getProfitMargin() : 0.0;
        if (margin < 0 || margin > 90) {
            return ResponseEntity.badRequest().body(Map.of("message", "Profit margin must be between 0% and 90%."));
        }

        int units = item.getEstimatedMonthlyUnits() != null ? item.getEstimatedMonthlyUnits() : 1;
        if (units < 1) {
            units = 1;
        }

        double sellingPrice = item.getSellingPrice() != null ? item.getSellingPrice() : 0.0;
        if (rawCostSum <= 0 && sellingPrice <= 0) {
            return ResponseEntity.badRequest().body(Map.of("message", "Enter a selling price or production cost greater than 0."));
        }

        double totalCost;
        double profitPerUnit;

        if (rawCostSum > 0) {
            totalCost = Math.round(rawCostSum * 100.0) / 100.0;
            sellingPrice = sellingPrice > 0
                    ? Math.round(sellingPrice * 100.0) / 100.0
                    : Math.round((totalCost / (1.0 - (margin / 100.0))) * 100.0) / 100.0;
            profitPerUnit = Math.round((sellingPrice - totalCost) * 100.0) / 100.0;
        } else {
            // Direct price mode: no cost breakdown calculated
            sellingPrice = Math.round(sellingPrice * 100.0) / 100.0;
            totalCost = 0.0;
            profitPerUnit = 0.0;
        }

        item.setOwnerEmail(item.getOwnerEmail().trim().toLowerCase());
        item.setProductName(item.getProductName().trim());
        item.setImageUrl(item.getImageUrl() != null ? item.getImageUrl().trim() : "");
        item.setInStore(item.isInStore());
        item.setMaterialCost(mat);
        item.setPackagingCost(pack);
        item.setLaborCost(lab);
        item.setOverheadCost(ovh);
        item.setTotalCost(totalCost);
        item.setProfitMargin(margin);
        item.setSellingPrice(sellingPrice);
        item.setProfitPerUnit(profitPerUnit);
        item.setEstimatedMonthlyUnits(units);

        return ResponseEntity.ok(pricingRepository.save(item));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> deletePricingItem(@PathVariable Long id) {
        if (!pricingRepository.existsById(id)) {
            return ResponseEntity.notFound().build();
        }
        pricingRepository.deleteById(id);
        return ResponseEntity.ok(Map.of("message", "Deleted"));
    }

    @PutMapping("/{id}/store")
    public ResponseEntity<?> updateStoreStatus(@PathVariable Long id, @RequestBody Map<String, Object> body) {
        return pricingRepository.findById(id)
                .<ResponseEntity<?>>map(existing -> {
                    if (body.containsKey("inStore")) {
                        existing.setInStore(Boolean.parseBoolean(String.valueOf(body.get("inStore"))));
                    }
                    if (body.containsKey("imageUrl") && body.get("imageUrl") != null) {
                        existing.setImageUrl(String.valueOf(body.get("imageUrl")).trim());
                    }
                    return ResponseEntity.ok(pricingRepository.save(existing));
                })
                .orElseGet(() -> ResponseEntity.notFound().build());
    }
    @PutMapping("/{id}")
    public ResponseEntity<?> updatePricingItem(@PathVariable Long id, @RequestBody PricingItem updated) {
        return pricingRepository.findById(id)
                .<ResponseEntity<?>>map(existing -> {
                    if (updated.getProductName() == null || updated.getProductName().trim().length() < 2) {
                        return ResponseEntity.badRequest()
                                .body(Map.of("message", "Product name must be at least 2 characters."));
                    }

                    double mat = updated.getMaterialCost() != null ? updated.getMaterialCost() : existing.getMaterialCost();
                    double pack = updated.getPackagingCost() != null ? updated.getPackagingCost() : existing.getPackagingCost();
                    double lab = updated.getLaborCost() != null ? updated.getLaborCost() : existing.getLaborCost();
                    double ovh = updated.getOverheadCost() != null ? updated.getOverheadCost() : existing.getOverheadCost();

                    if (mat < 0 || pack < 0 || lab < 0 || ovh < 0) {
                        return ResponseEntity.badRequest()
                                .body(Map.of("message", "Cost values cannot be negative."));
                    }

                    double rawCostSum = mat + pack + lab + ovh;
                    double margin = updated.getProfitMargin() != null ? updated.getProfitMargin() : existing.getProfitMargin();
                    if (margin < 0 || margin > 90) {
                        return ResponseEntity.badRequest()
                                .body(Map.of("message", "Profit margin must be between 0% and 90%."));
                    }

                    double sellingPrice = updated.getSellingPrice() != null ? updated.getSellingPrice() : existing.getSellingPrice();
                    if (rawCostSum <= 0 && sellingPrice <= 0) {
                        return ResponseEntity.badRequest()
                                .body(Map.of("message", "Enter a selling price or cost greater than 0."));
                    }

                    double totalCost;
                    double finalSellingPrice;
                    double profitPerUnit;

                    if (rawCostSum > 0) {
                        totalCost = Math.round(rawCostSum * 100.0) / 100.0;
                        finalSellingPrice = sellingPrice > 0
                                ? Math.round(sellingPrice * 100.0) / 100.0
                                : Math.round((totalCost / (1.0 - (margin / 100.0))) * 100.0) / 100.0;
                        profitPerUnit = Math.round((finalSellingPrice - totalCost) * 100.0) / 100.0;
                    } else {
                        totalCost = 0.0;
                        finalSellingPrice = Math.round(sellingPrice * 100.0) / 100.0;
                        profitPerUnit = 0.0;
                    }

                    existing.setProductName(updated.getProductName().trim());
                    existing.setMaterialCost(mat);
                    existing.setPackagingCost(pack);
                    existing.setLaborCost(lab);
                    existing.setOverheadCost(ovh);
                    existing.setTotalCost(totalCost);
                    existing.setProfitMargin(margin);
                    existing.setSellingPrice(finalSellingPrice);
                    existing.setProfitPerUnit(profitPerUnit);

                    if (updated.getEstimatedMonthlyUnits() != null && updated.getEstimatedMonthlyUnits() >= 1) {
                        existing.setEstimatedMonthlyUnits(updated.getEstimatedMonthlyUnits());
                    }
                    if (updated.getImageUrl() != null) {
                        existing.setImageUrl(updated.getImageUrl().trim());
                    }

                    return ResponseEntity.ok(pricingRepository.save(existing));
                })
                .orElseGet(() -> ResponseEntity.notFound().build());
    }
}