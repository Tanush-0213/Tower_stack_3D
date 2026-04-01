from django.urls import path
from django.contrib.auth import views as auth_views
from . import views

urlpatterns = [
    path('', views.index, name='index'),
    path('login/', views.signin, name='signin'),
    path('signup/', views.signup, name='signup'),
    path('play/', views.play_game, name='game_page'),
    path('logout/', views.logout_view, name='logout'),
    path('save_score/', views.save_score, name='save_score'),

    # --- SECURE PASSWORD RESET URLS ---
    # 1. Shows the form to enter email
    path('reset_password/', auth_views.PasswordResetView.as_view(template_name="game/fpass.html"), name="reset_password"),
    
    # 2. Shows a success message that the email was sent
    path('reset_password_sent/', auth_views.PasswordResetDoneView.as_view(template_name="game/password_reset_done.html"), name="password_reset_done"),
    
    # 3. The link in the email goes here (contains unique security token)
    path('reset/<uidb64>/<token>/', auth_views.PasswordResetConfirmView.as_view(template_name="game/password_reset_confirm.html"), name="password_reset_confirm"),
    
    # 4. Shows a success message that the password was changed
    path('reset_password_complete/', auth_views.PasswordResetCompleteView.as_view(template_name="game/password_reset_complete.html"), name="password_reset_complete"),
    path('setup_room/', views.setup_room, name='setup_room'),
    path('room/<int:room_id>/', views.play_room, name='play_room'),
    path('room/<int:room_id>/abandon/', views.abandon_room, name='abandon_room'), 
]