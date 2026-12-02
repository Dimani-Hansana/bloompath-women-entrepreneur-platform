package com.app.bloompath.model;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "pricing_items")
public class PricingItem {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String ownerEmail;

    @Column(nullable = false)
    private String productName;

    @Column(columnDefinition = "LONGTEXT")
    private String imageUrl;

    @Column(nullable = false)
    private boolean inStore = false;

    private Double materialCost = 0.0;
    private Double packagingCost = 0.0;
    private Double laborCost = 0.0;
    private Double overheadCost = 0.0;

    private Double totalCost = 0.0;
    private Double profitMargin = 0.0;
    private Double sellingPrice = 0.0;
    private Double profitPerUnit = 0.0;
    private Integer estimatedMonthlyUnits = 0;

    private LocalDateTime createdAt = LocalDateTime.now();

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public String getOwnerEmail() { return ownerEmail; }
    public void setOwnerEmail(String ownerEmail) { this.ownerEmail = ownerEmail; }

    public String getProductName() { return productName; }
    public void setProductName(String productName) { this.productName = productName; }

    public Double getMaterialCost() { return materialCost; }
    public void setMaterialCost(Double materialCost) { this.materialCost = materialCost; }

    public Double getPackagingCost() { return packagingCost; }
    public void setPackagingCost(Double packagingCost) { this.packagingCost = packagingCost; }

    public Double getLaborCost() { return laborCost; }
    public void setLaborCost(Double laborCost) { this.laborCost = laborCost; }

    public Double getOverheadCost() { return overheadCost; }
    public void setOverheadCost(Double overheadCost) { this.overheadCost = overheadCost; }

    public Double getTotalCost() { return totalCost; }
    public void setTotalCost(Double totalCost) { this.totalCost = totalCost; }

    public Double getProfitMargin() { return profitMargin; }
    public void setProfitMargin(Double profitMargin) { this.profitMargin = profitMargin; }

    public Double getSellingPrice() { return sellingPrice; }
    public void setSellingPrice(Double sellingPrice) { this.sellingPrice = sellingPrice; }

    public Double getProfitPerUnit() { return profitPerUnit; }
    public void setProfitPerUnit(Double profitPerUnit) { this.profitPerUnit = profitPerUnit; }

    public Integer getEstimatedMonthlyUnits() { return estimatedMonthlyUnits; }
    public void setEstimatedMonthlyUnits(Integer estimatedMonthlyUnits) { this.estimatedMonthlyUnits = estimatedMonthlyUnits; }

    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }

    public String getImageUrl() { return imageUrl; }
    public void setImageUrl(String imageUrl) { this.imageUrl = imageUrl; }

    public boolean isInStore() {return inStore;}
    public void setInStore(boolean inStore) {this.inStore = inStore;}
}
