package com.hotel.reservation.controller;

import com.hotel.reservation.dto.HousekeepingTaskDto;
import com.hotel.reservation.enums.TaskStatus;
import com.hotel.reservation.service.HousekeepingTaskService;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/housekeeping-tasks")
public class HousekeepingTaskController {

    private final HousekeepingTaskService service;

    public HousekeepingTaskController(HousekeepingTaskService service) {
        this.service = service;
    }

    @GetMapping
    public List<HousekeepingTaskDto> list(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) TaskStatus status,
            @RequestParam(required = false) Long roomId) {
        return service.getAll(search, status, roomId);
    }

    @GetMapping("/{id}")
    public HousekeepingTaskDto get(@PathVariable Long id) {
        return service.getById(id);
    }

    @PostMapping
    public ResponseEntity<HousekeepingTaskDto> create(@Valid @RequestBody HousekeepingTaskDto dto) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.create(dto));
    }

    @PutMapping("/{id}")
    public HousekeepingTaskDto update(@PathVariable Long id, @Valid @RequestBody HousekeepingTaskDto dto) {
        return service.update(id, dto);
    }

    @PutMapping("/{id}/complete")
    public HousekeepingTaskDto complete(@PathVariable Long id) {
        return service.completeTask(id);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        service.delete(id);
        return ResponseEntity.noContent().build();
    }
}
