package com.app.bloompath.repository;

import com.app.bloompath.model.CustomerOrder;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface CustomerOrderRepository extends JpaRepository<CustomerOrder, Long> {
    List<CustomerOrder> findByOwnerEmailOrderByIdDesc(String ownerEmail);
}