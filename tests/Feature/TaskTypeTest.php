<?php

namespace Tests\Feature;

use App\Models\Client;
use App\Models\Project;
use App\Models\Task;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class TaskTypeTest extends TestCase
{
    use RefreshDatabase;

    protected function setUpProject(): array
    {
        $pm = User::factory()->create(['team_role' => User::ROLE_PROJECT_MANAGER]);
        $client = Client::create(['company' => 'Acme', 'contact_person' => 'Sam', 'email' => 'sam@example.com', 'status' => 'active']);
        $project = Project::create(['client_id' => $client->id, 'name' => 'Website', 'status' => 'in_progress', 'priority' => 'medium']);

        return [$pm, $project];
    }

    public function test_task_is_created_and_updated_with_a_type(): void
    {
        [$pm, $project] = $this->setUpProject();

        $this->actingAs($pm)->post('/dpm/tasks', [
            'project_id' => $project->id, 'title' => 'Login fails on Safari', 'type' => 'bug', 'priority' => 'high',
        ])->assertSessionHasNoErrors();

        $task = Task::first();
        $this->assertSame('bug', $task->type);

        $this->actingAs($pm)->put("/dpm/tasks/{$task->id}", [
            'title' => $task->title, 'type' => 'enhancement', 'priority' => 'high', 'status' => 'todo',
        ])->assertSessionHasNoErrors();

        $this->assertSame('enhancement', $task->fresh()->type);
    }

    public function test_unknown_type_is_rejected(): void
    {
        [$pm, $project] = $this->setUpProject();

        $this->actingAs($pm)->post('/dpm/tasks', [
            'project_id' => $project->id, 'title' => 'X', 'type' => 'chore', 'priority' => 'low',
        ])->assertSessionHasErrors('type');
    }

    public function test_task_board_filters_by_type(): void
    {
        [$pm, $project] = $this->setUpProject();
        foreach (['bug' => 'Crash on save', 'feature' => 'Dark mode', 'enhancement' => 'Faster search'] as $type => $title) {
            Task::create(['project_id' => $project->id, 'title' => $title, 'type' => $type, 'priority' => 'medium', 'status' => 'todo']);
        }
        Task::create(['project_id' => $project->id, 'title' => 'Old task', 'priority' => 'medium', 'status' => 'todo']);

        $this->actingAs($pm)->get("/dpm/tasks?project_id={$project->id}&type=bug")
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->where('filters.type', 'bug')
                ->has('columns.todo', 1)
                ->where('columns.todo.0.title', 'Crash on save'));

        $this->actingAs($pm)->get("/dpm/tasks?project_id={$project->id}")
            ->assertInertia(fn ($page) => $page->has('columns.todo', 4));
    }
}
