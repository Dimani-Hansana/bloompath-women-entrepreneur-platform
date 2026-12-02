package com.app.bloompath.repository;

import com.app.bloompath.model.StoreProfile;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface StoreProfileRepository extends JpaRepository<StoreProfile, Long> {
    Optional<StoreProfile> findByOwnerEmail(String ownerEmail);
    List<StoreProfile> findByPublishedTrue();
}