package com.app.bloompath.controller;

import com.app.bloompath.model.CustomerOrder;
import com.app.bloompath.repository.CustomerOrderRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.Map;
import java.util.List;
import java.util.Optional;
import java.time.LocalDateTime;
import java.util.Map;

@RestController
@RequestMapping("/api/orders")
@CrossOrigin(origins = "*")
public class OrderController {

    private final CustomerOrderRepository orderRepository;

    public OrderController(CustomerOrderRepository orderRepository) {
        this.orderRepository = orderRepository;
    }

    @PostMapping
    public ResponseEntity<?> placeOrder(@RequestBody CustomerOrder order) {
        if (order.getOwnerEmail() == null || order.getOwnerEmail().isBlank()) {
            return ResponseEntity.badRequest().body(Map.of("message", "Store owner is required."));
        }
        if (order.getCustomerName() == null || order.getCustomerName().trim().length() < 2) {
            return ResponseEntity.badRequest().body(Map.of("message", "Please enter your name."));
        }
        if (order.getCustomerPhone() == null || order.getCustomerPhone().trim().length() < 7) {
            return ResponseEntity.badRequest().body(Map.of("message", "Please enter a valid contact number."));
        }
        if (order.getProductName() == null || order.getProductName().isBlank()) {
            return ResponseEntity.badRequest().body(Map.of("message", "Please select a product."));
        }
        if (order.getQuantity() < 1) {
            return ResponseEntity.badRequest().body(Map.of("message", "Quantity must be at least 1."));
        }

        double fee = order.getDeliveryFee() > 0 ? order.getDeliveryFee() : 0.0;
        double subtotal = order.getUnitPrice() * order.getQuantity();
        double total = Math.round((subtotal + fee) * 100.0) / 100.0;

        String method = (order.getPaymentMethod() != null && !order.getPaymentMethod().isBlank())
                ? order.getPaymentMethod().trim()
                : "Cash on Delivery (COD)";

        order.setOwnerEmail(order.getOwnerEmail().trim().toLowerCase());
        if (order.getCustomerEmail() != null && !order.getCustomerEmail().isBlank()) {
            order.setCustomerEmail(order.getCustomerEmail().trim().toLowerCase());
        }
        order.setCustomerName(order.getCustomerName().trim());
        order.setCustomerPhone(order.getCustomerPhone().trim());
        order.setCustomerAddress(order.getCustomerAddress() != null ? order.getCustomerAddress().trim() : "");
        order.setDeliveryFee(fee);
        order.setTotalAmount(total);
        order.setPaymentMethod(method);
        order.setStatus("Pending");
        order.setCreatedAt(LocalDateTime.now());

        return ResponseEntity.ok(orderRepository.save(order));
    }

    @GetMapping("/owner/{ownerEmail}")
    public ResponseEntity<?> getOwnerOrders(@PathVariable String ownerEmail) {
        return ResponseEntity.ok(
                orderRepository.findByOwnerEmailOrderByIdDesc(ownerEmail.trim().toLowerCase())
        );
    }

    @GetMapping("/{ownerEmail}")
    public ResponseEntity<List<CustomerOrder>> getOrdersByOwner(@PathVariable String ownerEmail) {
        return ResponseEntity.ok(
                orderRepository.findByOwnerEmailOrderByIdDesc(ownerEmail.trim().toLowerCase())
        );
    }

    @PutMapping("/{id}/status")
    public ResponseEntity<?> updateOrderStatus(@PathVariable Long id, @RequestBody Map<String, String> body) {
        String nextStatus = body.get("status");
        if (nextStatus == null || nextStatus.isBlank()) {
            return ResponseEntity.badRequest().body(Map.of("message", "Status is required."));
        }

        return orderRepository.findById(id)
                .<ResponseEntity<?>>map(order -> {
                    String current = order.getStatus() != null ? order.getStatus().trim().toUpperCase() : "PENDING";
                    if ("DELIVERED".equals(current) || "CANCELLED".equals(current)) {
                        return ResponseEntity.badRequest().body(
                                Map.of("message", "Order status is already " + current + " and cannot be changed.")
                        );
                    }
                    order.setStatus(nextStatus.trim().toUpperCase());
                    return ResponseEntity.ok(orderRepository.save(order));
                })
                .orElseGet(() -> ResponseEntity.notFound().build());
    }

    @PostMapping("/{id}/feedback")
    public ResponseEntity<?> submitFeedback(@PathVariable Long id, @RequestBody Map<String, Object> payload) {
        Optional<CustomerOrder> optOrder = orderRepository.findById(id);
        if (optOrder.isEmpty()) {
            return ResponseEntity.notFound().build();
        }
        CustomerOrder order = optOrder.get();
        if (!"DELIVERED".equalsIgnoreCase(order.getStatus())) {
            return ResponseEntity.badRequest().body(Map.of("message", "Feedback can only be submitted for delivered orders."));
        }
        int rating = payload.get("rating") != null ? Integer.parseInt(payload.get("rating").toString()) : 5;
        String feedback = payload.get("customerFeedback") != null ? payload.get("customerFeedback").toString().trim() : "";

        order.setRating(Math.max(1, Math.min(5, rating)));
        order.setCustomerFeedback(feedback);
        order.setFeedbackDate(LocalDateTime.now());
        return ResponseEntity.ok(orderRepository.save(order));
    }

    @PostMapping("/{id}/reply")
    public ResponseEntity<?> replyToFeedback(@PathVariable Long id, @RequestBody Map<String, String> payload) {
        Optional<CustomerOrder> optOrder = orderRepository.findById(id);
        if (optOrder.isEmpty()) {
            return ResponseEntity.notFound().build();
        }
        CustomerOrder order = optOrder.get();
        if (order.getCustomerFeedback() == null || order.getCustomerFeedback().isBlank()) {
            return ResponseEntity.badRequest().body(Map.of("message", "No customer feedback found for this order."));
        }
        order.setOwnerReply(payload.getOrDefault("ownerReply", "").trim());
        order.setOwnerReplyDate(LocalDateTime.now());
        return ResponseEntity.ok(orderRepository.save(order));
    }

}